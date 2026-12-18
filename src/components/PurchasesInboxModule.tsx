import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Inbox,
  Search,
  Eye,
  Check,
  X,
  CheckCircle2,
  ArrowLeft,
  Paperclip,
  Download,
  ExternalLink,
  FileText,
  ArrowRight,
  CheckCheck,
  AlertCircle,
  FileSignature,
  FileDown,
  Save,
  Send,
  Building2,
  FileSpreadsheet,
} from 'lucide-react';
import {
  useWeeklyOrderNotes,
  useDecideOrderNoteItem,
  useApproveAllPendingNoteItems,
  useFinalizeOrderNoteReview,
  useSaveOrderNotePODraft,
  useEmitOrderNotePurchaseOrders,
  useUpdateOrderNoteItemNotes,
  useSuppliers,
} from '../hooks/useData';
import { useAuth } from '../contexts/AuthContext';
import type {
  PurchaseOrder,
  WeeklyOrderNote,
  WeeklyOrderNoteItem,
  WeeklyOrderNoteOrigin,
  WeeklyOrderNoteQuote,
  WeeklyOrderNoteStatus,
} from '../lib/types';
import { ClinicalPagination } from './common/ClinicalPagination';
import { PurchaseOrderDetailModal } from './common/PurchaseOrderDetailModal';
import { OrderNoteWorkflowStepper } from './common/OrderNoteWorkflowStepper';
import { exportPurchaseOrderPdf } from '../lib/orderPdfExport';
import { exportWeeklyOrderNoteExcel, exportWeeklyOrderNotePdf } from '../lib/weeklyOrderNoteExport';

interface PurchasesInboxModuleProps {
  onNavigate?: (moduleId: string) => void;
}

type LocalItemEdit = {
  approvedQty: number;
  approvedUnitPrice: number;
  purchaseNotes: string;
};

type SupplierAssignment = {
  supplierId: string;
  supplierName: string;
  customMode: boolean;
};

const PAYMENT_CONDITIONS = [
  'Cuenta corriente 30 días',
  'Cuenta corriente 15 días',
  'Cuenta corriente 60 días',
  'Contado / Transferencia',
  'Cheque 30 días',
  'Cheque 30/60 días',
  'A convenir',
];

const STATUS_META: Record<WeeklyOrderNoteStatus, { label: string; badgeClass: string }> = {
  borrador: { label: 'Borrador', badgeClass: 'bg-slate-100 text-slate-600 border-slate-200' },
  por_revisar: { label: 'Por revisar', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  en_revision: { label: 'En revisión', badgeClass: 'bg-blue-50 text-ecar-blue border-blue-200' },
  aprobada: { label: 'Aprobada', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  parcial: { label: 'Parcial', badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  devuelta: { label: 'Devuelta', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const ORIGIN_META: Record<WeeklyOrderNoteOrigin, { label: string; badgeClass: string }> = {
  nota_semanal: {
    label: 'Nota Semanal',
    badgeClass: 'bg-blue-50 text-ecar-blue border-blue-200',
  },
  pedido_obra: {
    label: 'Pedido de Obra',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
};

const ITEM_TYPE_LABELS: Record<string, string> = {
  insumo: 'Insumo',
  material: 'Material',
  herramienta: 'Herramienta',
  servicio: 'Servicio',
};

function formatARS(value: number): string {
  return `$ ${Math.round(value || 0).toLocaleString('es-AR')}`;
}

function formatDateAR(iso?: string | null): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function isImageQuote(q: WeeklyOrderNoteQuote): boolean {
  const mime = (q.mime_type || '').toLowerCase();
  const name = q.file_name.toLowerCase();
  return mime.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(name);
}

function isPdfQuote(q: WeeklyOrderNoteQuote): boolean {
  const mime = (q.mime_type || '').toLowerCase();
  const name = q.file_name.toLowerCase();
  return mime === 'application/pdf' || name.endsWith('.pdf');
}

function hasEmittedPOs(note: WeeklyOrderNote): boolean {
  const pos = note.purchase_orders || [];
  return pos.some(po => po.status !== 'borrador' && po.supplier_name !== 'A Definir');
}

export const PurchasesInboxModule: React.FC<PurchasesInboxModuleProps> = ({ onNavigate }) => {
  const { profile, hasModule } = useAuth();
  const { data: allNotes = [], isLoading } = useWeeklyOrderNotes();
  const { data: suppliers = [] } = useSuppliers();

  const decideItem = useDecideOrderNoteItem();
  const approveAllPending = useApproveAllPendingNoteItems();
  const finalizeReview = useFinalizeOrderNoteReview();
  const savePODraft = useSaveOrderNotePODraft();
  const emitPOs = useEmitOrderNotePurchaseOrders();
  const updateItemNotes = useUpdateOrderNoteItemNotes();

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [subStep, setSubStep] = useState<'review' | 'generate_oc'>('review');

  // Inbox filters
  const [statusTab, setStatusTab] = useState<'all' | 'por_revisar' | 'en_revision' | 'cerrados'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | WeeklyOrderNoteOrigin>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Local edits per item inside Paso 03 (Review view)
  const [itemEdits, setItemEdits] = useState<Record<string, LocalItemEdit>>({});
  const [missingReasonItemId, setMissingReasonItemId] = useState<string | null>(null);
  const notesInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Paso 04 (Generate OC) state
  const [supplierAssignments, setSupplierAssignments] = useState<Record<string, SupplierAssignment>>({});
  const [bulkSupplierId, setBulkSupplierId] = useState('');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState('Pañol Central');
  const [paymentCondition, setPaymentCondition] = useState('Cuenta corriente 30 días');
  const [supplierNotes, setSupplierNotes] = useState('');

  // Quote viewer modal
  const [viewerItem, setViewerItem] = useState<WeeklyOrderNoteItem | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);

  // Inline OC detail modal
  const [activePOModal, setActivePOModal] = useState<PurchaseOrder | null>(null);

  // Clinical inline toast notification
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const toast = useMemo(
    () => ({
      success: (text: string) => {
        setNotice({ type: 'success', text });
        window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 4500);
      },
      error: (text: string) => {
        setNotice({ type: 'error', text });
        window.setTimeout(() => setNotice(prev => (prev?.text === text ? null : prev)), 6000);
      },
    }),
    []
  );

  // Only notes submitted to Compras (exclude drafts)
  const inboxNotes = useMemo(
    () => allNotes.filter(n => n.status !== 'borrador'),
    [allNotes]
  );

  const selectedNote: WeeklyOrderNote | null = useMemo(
    () => (selectedNoteId ? inboxNotes.find(n => n.id === selectedNoteId) || null : null),
    [inboxNotes, selectedNoteId]
  );

  // Sync local edits whenever selectedNote changes or refreshes
  useEffect(() => {
    if (!selectedNote?.items) return;
    setItemEdits(prev => {
      const next: Record<string, LocalItemEdit> = {};
      for (const it of selectedNote.items!) {
        const existing = prev[it.id];
        next[it.id] = existing ?? {
          approvedQty: Number(it.approved_qty ?? it.requested_qty) || 0,
          approvedUnitPrice: Number(it.approved_unit_price ?? it.requested_unit_price) || 0,
          purchaseNotes: it.purchase_notes || '',
        };
      }
      return next;
    });
  }, [selectedNote?.id, selectedNote?.items?.length]);

  const kpis = useMemo(() => {
    const porRevisar = inboxNotes.filter(n => n.status === 'por_revisar').length;
    const enRevision = inboxNotes.filter(n => n.status === 'en_revision').length;
    const cerrados = inboxNotes.filter(
      n => n.status === 'aprobada' || n.status === 'parcial' || n.status === 'devuelta'
    ).length;
    return { porRevisar, enRevision, cerrados };
  }, [inboxNotes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inboxNotes.filter(n => {
      if (statusTab === 'por_revisar' && n.status !== 'por_revisar') return false;
      if (statusTab === 'en_revision' && n.status !== 'en_revision') return false;
      if (
        statusTab === 'cerrados' &&
        n.status !== 'aprobada' &&
        n.status !== 'parcial' &&
        n.status !== 'devuelta'
      ) {
        return false;
      }
      if (originFilter !== 'all' && n.origin_type !== originFilter) return false;
      if (!q) return true;
      const inItems = (n.items || []).some(it =>
        `${it.description} ${it.measure || ''}`.toLowerCase().includes(q)
      );
      return (
        n.code.toLowerCase().includes(q) ||
        n.sector_label.toLowerCase().includes(q) ||
        (n.requester_name || '').toLowerCase().includes(q) ||
        inItems
      );
    });
  }, [inboxNotes, statusTab, originFilter, search]);

  const paginatedNotes = useMemo(() => {
    const start = (page - 1) * 50;
    return filteredNotes.slice(start, start + 50);
  }, [filteredNotes, page]);

  const initStep04State = (note: WeeklyOrderNote) => {
    const approved = (note.items || []).filter(i => i.decision === 'aprobado' && !i.purchase_order_id);
    const nextAssignments: Record<string, SupplierAssignment> = {};
    for (const it of approved) {
      const preId = it.assigned_supplier_id || '';
      const preName = it.assigned_supplier_name || '';
      // If item has a single quote with a supplier_name and no supplier assigned yet, prefill hint
      const quoteHintName = !preName ? it.quotes?.[0]?.supplier_name || '' : '';
      const matchedSup = quoteHintName
        ? suppliers.find(s => s.name.toLowerCase() === quoteHintName.trim().toLowerCase())
        : null;
      nextAssignments[it.id] = {
        supplierId: preId || matchedSup?.id || '',
        supplierName: preName || matchedSup?.name || quoteHintName || '',
        customMode: Boolean((preName && !preId) || (quoteHintName && !matchedSup)),
      };
    }
    setSupplierAssignments(nextAssignments);
    setBulkSupplierId('');
    setDeliveryDate(note.delivery_date || '');
    setDeliveryLocation(note.delivery_location || note.destination || 'Pañol Central');
    setPaymentCondition(note.payment_condition || 'Cuenta corriente 30 días');
    setSupplierNotes(note.supplier_notes || '');
  };

  const openNoteReview = (note: WeeklyOrderNote) => {
    const initial: Record<string, LocalItemEdit> = {};
    (note.items || []).forEach(it => {
      initial[it.id] = {
        approvedQty: Number(it.approved_qty ?? it.requested_qty) || 0,
        approvedUnitPrice: Number(it.approved_unit_price ?? it.requested_unit_price) || 0,
        purchaseNotes: it.purchase_notes || '',
      };
    });
    setItemEdits(initial);
    setMissingReasonItemId(null);
    setSelectedNoteId(note.id);
    setSubStep('review');
  };

  const openStep04 = (note: WeeklyOrderNote) => {
    initStep04State(note);
    setSubStep('generate_oc');
  };

  const updateItemEdit = (itemId: string, patch: Partial<LocalItemEdit>) => {
    setItemEdits(prev => ({
      ...prev,
      [itemId]: {
        approvedQty: prev[itemId]?.approvedQty ?? 1,
        approvedUnitPrice: prev[itemId]?.approvedUnitPrice ?? 0,
        purchaseNotes: prev[itemId]?.purchaseNotes ?? '',
        ...patch,
      },
    }));
    if (patch.purchaseNotes && patch.purchaseNotes.trim() && missingReasonItemId === itemId) {
      setMissingReasonItemId(null);
    }
  };

  const handleDecide = async (item: WeeklyOrderNoteItem, decision: 'aprobado' | 'rechazado') => {
    if (!selectedNote) return;
    const edit = itemEdits[item.id] || {
      approvedQty: Number(item.approved_qty ?? item.requested_qty) || 0,
      approvedUnitPrice: Number(item.approved_unit_price ?? item.requested_unit_price) || 0,
      purchaseNotes: item.purchase_notes || '',
    };

    if (decision === 'rechazado' && !edit.purchaseNotes.trim()) {
      setMissingReasonItemId(item.id);
      toast.error('Para rechazar un ítem debés ingresar el motivo en "Observación de Compras".');
      notesInputRefs.current[item.id]?.focus();
      return;
    }

    try {
      await decideItem.mutateAsync({
        noteId: selectedNote.id,
        noteCurrentStatus: selectedNote.status,
        itemId: item.id,
        requestedQty: Number(item.requested_qty) || 0,
        requestedUnitPrice: Number(item.requested_unit_price) || 0,
        decision,
        approvedQty: edit.approvedQty,
        approvedUnitPrice: edit.approvedUnitPrice,
        purchaseNotes: edit.purchaseNotes,
        decidedBy: profile?.full_name || profile?.email || 'Compras',
      });
      toast.success(decision === 'aprobado' ? 'Ítem aprobado.' : 'Ítem rechazado.');
    } catch (err: any) {
      toast.error(err?.message || 'Error al guardar la decisión');
    }
  };

  const handleApproveAllPending = async () => {
    if (!selectedNote) return;
    const pending = (selectedNote.items || []).filter(i => i.decision === 'pendiente');
    if (pending.length === 0) return;

    const mergedPending = pending.map(it => {
      const edit = itemEdits[it.id];
      return {
        ...it,
        approved_qty: edit ? edit.approvedQty : it.approved_qty ?? it.requested_qty,
        approved_unit_price: edit
          ? edit.approvedUnitPrice
          : it.approved_unit_price ?? it.requested_unit_price,
      };
    });

    try {
      await approveAllPending.mutateAsync({
        noteId: selectedNote.id,
        noteCurrentStatus: selectedNote.status,
        pendingItems: mergedPending,
        decidedBy: profile?.full_name || profile?.email || 'Compras',
      });
      toast.success(`Se aprobaron ${pending.length} ítems pendientes.`);
    } catch (err: any) {
      toast.error(err?.message || 'Error al aprobar ítems pendientes');
    }
  };

  const handleCloseAllRejected = async () => {
    if (!selectedNote) return;
    try {
      await finalizeReview.mutateAsync({
        note: selectedNote,
        reviewedBy: profile?.full_name || profile?.email || 'Compras',
      });
      toast.success('Nota cerrada y devuelta a Logística con los motivos de rechazo.');
    } catch (err: any) {
      toast.error(err?.message || 'Error al cerrar revisión');
    }
  };

  const handleBulkAssignSupplier = (supId: string) => {
    setBulkSupplierId(supId);
    if (!supId || !selectedNote) return;
    const sup = suppliers.find(s => s.id === supId);
    if (!sup) return;
    const approved = (selectedNote.items || []).filter(i => i.decision === 'aprobado' && !i.purchase_order_id);
    setSupplierAssignments(prev => {
      const next = { ...prev };
      approved.forEach(it => {
        next[it.id] = { supplierId: sup.id, supplierName: sup.name, customMode: false };
      });
      return next;
    });
  };

  const handleSavePODraft = async () => {
    if (!selectedNote) return;
    const approved = (selectedNote.items || []).filter(i => i.decision === 'aprobado' && !i.purchase_order_id);
    try {
      await savePODraft.mutateAsync({
        noteId: selectedNote.id,
        deliveryDate: deliveryDate || null,
        deliveryLocation,
        paymentCondition,
        supplierNotes,
        assignments: approved.map(it => {
          const a = supplierAssignments[it.id];
          return {
            itemId: it.id,
            supplierId: a?.supplierId || null,
            supplierName: a?.supplierName || '',
          };
        }),
      });
      toast.success('Borrador de Orden de Compra guardado.');
    } catch (err: any) {
      toast.error(err?.message || 'Error al guardar borrador');
    }
  };

  const handleEmitPOs = async () => {
    if (!selectedNote) return;
    const approved = (selectedNote.items || []).filter(i => i.decision === 'aprobado' && !i.purchase_order_id);
    if (approved.length === 0) {
      toast.error('No hay ítems aprobados para emitir.');
      return;
    }
    const missingSup = approved.filter(it => !(supplierAssignments[it.id]?.supplierName || '').trim());
    if (missingSup.length > 0) {
      toast.error(`Falta asignar proveedor a ${missingSup.length} ítem(s).`);
      return;
    }
    if (!deliveryDate) {
      toast.error('Ingresá la fecha de entrega antes de emitir.');
      return;
    }

    try {
      const res = await emitPOs.mutateAsync({
        note: selectedNote,
        deliveryDate,
        deliveryLocation,
        paymentCondition,
        supplierNotes,
        emittedBy: profile?.full_name || profile?.email || 'Compras',
        assignments: approved.map(it => {
          const a = supplierAssignments[it.id];
          return {
            item: it,
            supplierId: a?.supplierId || null,
            supplierName: a?.supplierName || '',
          };
        }),
      });
      toast.success(
        res.createdPOs.length === 1
          ? `Orden de Compra ${res.createdPOs[0].po_number} emitida y enviada a Logística.`
          : `Se emitieron ${res.createdPOs.length} Órdenes de Compra (una por proveedor) y se enviaron a Logística.`
      );
      setSubStep('review');
    } catch (err: any) {
      toast.error(err?.message || 'Error al emitir las Órdenes de Compra');
    }
  };

  const openQuoteViewer = (item: WeeklyOrderNoteItem) => {
    const quotes = item.quotes || [];
    if (quotes.length === 0) return;
    setViewerItem(item);
    setSelectedQuoteId(quotes[0].id);
  };

  const noticeBanner = notice ? (
    <div
      className={`fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2.5 ${
        notice.type === 'success'
          ? 'bg-emerald-950 text-emerald-50 border-emerald-700'
          : 'bg-rose-950 text-rose-50 border-rose-700'
      }`}
    >
      {notice.type === 'success' ? (
        <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
      ) : (
        <AlertCircle size={15} className="text-rose-400 shrink-0" />
      )}
      <span>{notice.text}</span>
      <button
        type="button"
        onClick={() => setNotice(null)}
        className="ml-1 text-white/60 hover:text-white"
      >
        <X size={13} />
      </button>
    </div>
  ) : null;

  const activeQuote =
    viewerItem?.quotes?.find(q => q.id === selectedQuoteId) || viewerItem?.quotes?.[0] || null;

  const quoteViewerModal =
    viewerItem && activeQuote ? (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                Presupuestos adjuntos — {viewerItem.description}
              </h3>
              <p className="text-xs text-slate-500">
                {viewerItem.quotes?.length || 0} archivo(s) cargado(s) por Logística
              </p>
            </div>
            <button
              type="button"
              onClick={() => setViewerItem(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X size={16} />
            </button>
          </div>

          {(viewerItem.quotes?.length || 0) > 1 && (
            <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap gap-2">
              {viewerItem.quotes!.map((q, i) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuoteId(q.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                    q.id === activeQuote.id
                      ? 'bg-ecar-blue text-white border-ecar-blue'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  #{i + 1} {q.supplier_name || q.file_name}
                  {q.quoted_amount != null ? ` (${formatARS(q.quoted_amount)})` : ''}
                </button>
              ))}
            </div>
          )}

          <div className="px-5 py-3 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-600">
              <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                <FileText size={14} className="text-ecar-blue" /> {activeQuote.file_name}
              </span>
              {activeQuote.supplier_name && (
                <span>
                  Proveedor: <strong className="text-slate-800">{activeQuote.supplier_name}</strong>
                </span>
              )}
              {activeQuote.quoted_amount != null && (
                <span className="tabular-nums">
                  Cotizado:{' '}
                  <strong className="text-ecar-blue">{formatARS(activeQuote.quoted_amount)}</strong>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <a
                href={activeQuote.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 font-semibold hover:bg-slate-50"
              >
                <ExternalLink size={13} /> Abrir en pestaña
              </a>
              <a
                href={activeQuote.file_url}
                download={activeQuote.file_name}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-ecar-blue text-white font-semibold hover:bg-blue-700"
              >
                <Download size={13} /> Descargar
              </a>
            </div>
          </div>

          <div className="flex-1 bg-slate-100 p-4 overflow-auto flex items-center justify-center min-h-[380px]">
            {isImageQuote(activeQuote) ? (
              <img
                src={activeQuote.file_url}
                alt={activeQuote.file_name}
                className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-sm bg-white"
              />
            ) : isPdfQuote(activeQuote) ? (
              <iframe
                src={activeQuote.file_url}
                title={activeQuote.file_name}
                className="w-full h-[60vh] rounded-lg border border-slate-200 bg-white"
              />
            ) : (
              <div className="text-center p-8 bg-white rounded-xl border border-slate-200 max-w-md">
                <FileText size={36} className="mx-auto text-ecar-blue mb-3" />
                <div className="text-sm font-bold text-slate-900">{activeQuote.file_name}</div>
                <p className="text-xs text-slate-500 mt-1">
                  Este formato de archivo no tiene vista previa integrada. Podés descargarlo para revisarlo.
                </p>
                <a
                  href={activeQuote.file_url}
                  download={activeQuote.file_name}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700"
                >
                  <Download size={14} /> Descargar archivo
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    ) : null;

  // ==================== VIEW: PASO 04 — GENERAR ORDEN DE COMPRA ====================
  if (selectedNote && subStep === 'generate_oc') {
    const approvedItems = (selectedNote.items || []).filter(
      i => i.decision === 'aprobado' && !i.purchase_order_id
    );
    const maxPriority = approvedItems.some(i => i.priority === 'urgente')
      ? 'Urgente'
      : approvedItems.some(i => i.priority === 'alta')
        ? 'Alta'
        : 'Normal';

    // Live preview grouped by supplier
    const missingSupplierCount = approvedItems.filter(
      it => !(supplierAssignments[it.id]?.supplierName || '').trim()
    ).length;

    const previewGroups = (() => {
      const map = new Map<string, { supplierName: string; itemsCount: number; total: number }>();
      for (const it of approvedItems) {
        const a = supplierAssignments[it.id];
        const name = (a?.supplierName || '').trim();
        if (!name) continue;
        const key = a?.supplierId ? `id:${a.supplierId}` : `name:${name.toLowerCase()}`;
        const sub =
          (Number(it.approved_qty ?? it.requested_qty) || 0) *
          (Number(it.approved_unit_price ?? it.requested_unit_price) || 0);
        const ex = map.get(key);
        if (ex) {
          ex.itemsCount += 1;
          ex.total += sub;
        } else {
          map.set(key, { supplierName: name, itemsCount: 1, total: sub });
        }
      }
      return Array.from(map.values());
    })();

    const canEmit =
      approvedItems.length > 0 && missingSupplierCount === 0 && Boolean(deliveryDate) && !emitPOs.isPending;

    const validationHint =
      missingSupplierCount > 0
        ? `Falta asignar proveedor a ${missingSupplierCount} ítem(s).`
        : !deliveryDate
          ? 'Falta la fecha de entrega.'
          : `Listo para emitir ${previewGroups.length} Orden${previewGroups.length > 1 ? 'es' : ''} de Compra hacia Logística.`;

    return (
      <div className="space-y-5">
        {noticeBanner}
        {quoteViewerModal}

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSubStep('review')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft size={14} /> Volver a Revisión por ítem
          </button>
          <div className="text-xs text-slate-500">
            ECAR &rsaquo; Ger. Compras &rsaquo;{' '}
            <span className="font-semibold text-slate-800">Generar orden de compra</span>
          </div>
        </div>

        <OrderNoteWorkflowStepper currentStep={4} />

        {/* Dark Banner */}
        <div className="rounded-xl bg-slate-900 text-white p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ecar-blue/25 text-sky-200 border border-sky-400/30">
              Gerencia de Compras · Pedidos &rsaquo; {selectedNote.code}
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Generar orden de compra</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Los ítems aprobados ya están cargados. Compras solo elige proveedor, fecha de entrega y condición de pago, y emite. La OC sale junto con la nota aprobada hacia Logística.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200">
              {selectedNote.code}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold">
              Paso 04 · Emisión OC
            </span>
          </div>
        </div>

        {/* Inherited metadata strip */}
        <div className="bg-white rounded-xl border border-slate-200 px-5 py-3.5 shadow-2xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Heredado de la nota
            </span>
            <span>
              Origen <strong className="font-mono text-slate-900">{selectedNote.code}</strong>
            </span>
            <span>
              Obra / sector <strong className="text-slate-900">{selectedNote.sector_label}</strong>
            </span>
            <span>
              Solicitante <strong className="text-slate-900">{selectedNote.requester_name}</strong>
            </span>
            <span>
              Prioridad <strong className="text-slate-900">{maxPriority}</strong>
            </span>
          </div>
          <div className="text-[11px] text-slate-400">
            No se vuelve a cargar: número, tipo, proyecto, urgencia y trazabilidad salen solos.
          </div>
        </div>

        {/* Section 1: Proveedor por ítem */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                1 · Proveedor por ítem ({approvedItems.length} aprobados)
              </h2>
              <p className="text-xs text-slate-500">
                Cantidad y precio vienen de la revisión. Si elegís más de un proveedor, se emite una OC por proveedor.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs font-semibold text-slate-500">Asignar a todos</span>
              <select
                value={bulkSupplierId}
                onChange={e => handleBulkAssignSupplier(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 min-w-[200px]"
              >
                <option value="">— Elegir proveedor —</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[860px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pl-4 pr-2 w-10">N°</th>
                  <th className="py-2.5 px-3">Ítem</th>
                  <th className="py-2.5 px-3 text-right w-24">Cant.</th>
                  <th className="py-2.5 px-3 text-right w-28">Precio Unit.</th>
                  <th className="py-2.5 px-3 text-right w-28">Subtotal</th>
                  <th className="py-2.5 px-3 min-w-[240px]">Proveedor *</th>
                  <th className="py-2.5 pl-2 pr-4 text-center w-24">Presup.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {approvedItems.map((it, idx) => {
                  const qty = Number(it.approved_qty ?? it.requested_qty) || 0;
                  const price = Number(it.approved_unit_price ?? it.requested_unit_price) || 0;
                  const sub = qty * price;
                  const assign = supplierAssignments[it.id] || {
                    supplierId: '',
                    supplierName: '',
                    customMode: false,
                  };
                  const quotesCount = it.quotes?.length || 0;

                  return (
                    <tr key={it.id} className="hover:bg-slate-50/50">
                      <td className="py-3 pl-4 pr-2 font-mono text-slate-400 font-semibold">
                        {it.line_number || idx + 1}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {it.description}{' '}
                          {it.measure && <span className="font-normal text-slate-500">{it.measure}</span>}
                        </div>
                        {it.purchase_notes && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{it.purchase_notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {qty} {it.unit}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {formatARS(price)}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {formatARS(sub)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="space-y-1.5">
                          <select
                            value={assign.customMode ? '__custom__' : assign.supplierId}
                            onChange={e => {
                              const val = e.target.value;
                              if (val === '__custom__') {
                                setSupplierAssignments(prev => ({
                                  ...prev,
                                  [it.id]: { supplierId: '', supplierName: assign.supplierName || '', customMode: true },
                                }));
                              } else {
                                const sup = suppliers.find(s => s.id === val);
                                setSupplierAssignments(prev => ({
                                  ...prev,
                                  [it.id]: {
                                    supplierId: sup?.id || '',
                                    supplierName: sup?.name || '',
                                    customMode: false,
                                  },
                                }));
                              }
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-lg border text-xs bg-white focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 ${
                              !assign.supplierName.trim()
                                ? 'border-amber-300 bg-amber-50/40'
                                : 'border-slate-200'
                            }`}
                          >
                            <option value="">— Seleccionar proveedor —</option>
                            {suppliers.map(s => (
                              <option key={s.id} value={s.id}>
                                {s.name}
                              </option>
                            ))}
                            <option value="__custom__">+ Otro proveedor (escribir nombre)</option>
                          </select>
                          {assign.customMode && (
                            <input
                              type="text"
                              value={assign.supplierName}
                              onChange={e =>
                                setSupplierAssignments(prev => ({
                                  ...prev,
                                  [it.id]: {
                                    supplierId: '',
                                    supplierName: e.target.value,
                                    customMode: true,
                                  },
                                }))
                              }
                              placeholder="Nombre del proveedor..."
                              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                            />
                          )}
                        </div>
                      </td>
                      <td className="py-3 pl-2 pr-4 text-center">
                        {quotesCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => openQuoteViewer(it)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-blue-200 bg-blue-50 text-ecar-blue text-[11px] font-bold hover:bg-blue-100"
                          >
                            <Eye size={12} /> {quotesCount}
                          </button>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Section 2: Entrega y pago */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              2 · Entrega y pago{' '}
              <span className="font-normal text-slate-500 text-xs">(aplica a todas las OC de esta nota)</span>
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Fecha de entrega *
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={e => setDeliveryDate(e.target.value)}
                className={`w-full px-3 py-2 rounded-lg border text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 ${
                  !deliveryDate ? 'border-amber-400 bg-amber-50/30' : 'border-slate-200'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Lugar de entrega
              </label>
              <input
                type="text"
                value={deliveryLocation}
                onChange={e => setDeliveryLocation(e.target.value)}
                placeholder="Pañol Central / Obra"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Condición de pago
              </label>
              <select
                value={paymentCondition}
                onChange={e => setPaymentCondition(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
              >
                {PAYMENT_CONDITIONS.map(c => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Nota para el proveedor <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <input
              type="text"
              value={supplierNotes}
              onChange={e => setSupplierNotes(e.target.value)}
              placeholder="Horario de recepción, contacto en pañol, etc."
              className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
            />
          </div>
        </div>

        {/* Section 3: Se van a emitir */}
        <div className="space-y-3">
          <h2 className="text-sm font-bold text-slate-900">
            3 · Se van a emitir {previewGroups.length > 0 ? `(${previewGroups.length} OC)` : ''}
          </h2>

          {previewGroups.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {previewGroups.map((g, idx) => {
                const suffix = previewGroups.length > 1 ? `-${String.fromCharCode(65 + idx)}` : '';
                const previewCode = `OC-${selectedNote.code}${suffix}`;
                return (
                  <div
                    key={g.supplierName + idx}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-ecar-blue">{previewCode}</div>
                      <div className="text-sm font-bold text-slate-900 truncate flex items-center gap-1.5 mt-0.5">
                        <Building2 size={13} className="text-slate-400 shrink-0" />
                        <span className="truncate">{g.supplierName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {g.itemsCount} ítem{g.itemsCount !== 1 ? 's' : ''} · {paymentCondition}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatARS(g.total)}
                      </div>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        Emitida
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 px-5 py-4 shadow-2xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className={`text-xs font-medium ${canEmit ? 'text-emerald-700' : 'text-amber-700'}`}>
              {validationHint}
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                disabled={savePODraft.isPending}
                onClick={handleSavePODraft}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                <Save size={14} /> Guardar borrador
              </button>
              <button
                type="button"
                disabled={!canEmit}
                onClick={handleEmitPOs}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 disabled:bg-slate-400 disabled:cursor-not-allowed shadow-xs transition-colors"
              >
                <Send size={14} />
                {emitPOs.isPending ? 'Emitiendo OC...' : 'Emitir OC y enviar a Logística →'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== VIEW: PASO 03 — ITEM-BY-ITEM REVIEW ====================
  if (selectedNote) {
    const items = selectedNote.items || [];
    const linkedPOs = selectedNote.purchase_orders || [];
    const emittedPOs = linkedPOs.filter(po => po.status !== 'borrador' && po.supplier_name !== 'A Definir');
    const noteHasEmittedPOs = emittedPOs.length > 0;

    const pendingItems = items.filter(i => i.decision === 'pendiente');
    const approvedItems = items.filter(i => i.decision === 'aprobado');
    const readyToEmitItems = approvedItems.filter(i => !i.purchase_order_id);
    const changedApprovedCount = approvedItems.filter(i => i.has_changes).length;
    const rejectedItems = items.filter(i => i.decision === 'rechazado');
    const isClosed =
      selectedNote.status === 'devuelta' ||
      ((selectedNote.status === 'aprobada' || selectedNote.status === 'parcial') &&
        pendingItems.length === 0 &&
        readyToEmitItems.length === 0);

    const totalRequested = items.reduce(
      (s, it) => s + (Number(it.requested_qty) || 0) * (Number(it.requested_unit_price) || 0),
      0
    );
    const totalApproved = approvedItems.reduce((s, it) => {
      const q = Number(it.approved_qty ?? it.requested_qty) || 0;
      const p = Number(it.approved_unit_price ?? it.requested_unit_price) || 0;
      return s + q * p;
    }, 0);

    const statusInfo = STATUS_META[selectedNote.status] || STATUS_META.por_revisar;
    const needsStep04Emission = readyToEmitItems.length > 0 && !noteHasEmittedPOs && (selectedNote.status === 'aprobada' || selectedNote.status === 'parcial');

    return (
      <div className="space-y-5">
        {noticeBanner}
        {quoteViewerModal}
        <PurchaseOrderDetailModal po={activePOModal} onClose={() => setActivePOModal(null)} />

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedNoteId(null)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft size={14} /> Volver a Pedidos
          </button>
          <div className="text-xs text-slate-500">
            ECAR &rsaquo; Ger. Compras &rsaquo;{' '}
            <span className="font-semibold text-slate-800">Revisión por ítem</span>
          </div>
        </div>

        <OrderNoteWorkflowStepper currentStep={noteHasEmittedPOs ? 5 : 3} />

        {/* Dark Header Banner */}
        <div className="rounded-xl bg-slate-900 text-white p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ecar-blue/25 text-sky-200 border border-sky-400/30">
              Gerencia de Compras · Pedidos &rsaquo; {selectedNote.code}
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Revisión por ítem</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Cada ítem se aprueba o se rechaza por separado. Compras ve los presupuestos adjuntos, puede corregir cantidad y precio, y el sistema guarda el valor original.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200">
              {selectedNote.code}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold">
              {statusInfo.label}
            </span>
          </div>
        </div>

        {/* 4 Live KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Pendientes</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
              {pendingItems.length}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Aprobados</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-emerald-700 tabular-nums">
                {approvedItems.length}
              </span>
              <span className="text-xs font-semibold text-amber-700">
                ({changedApprovedCount} con cambios)
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Rechazados</div>
            <div className="mt-1 text-2xl font-extrabold text-rose-700 tabular-nums">
              {rejectedItems.length}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Solicitado &rarr; Aprobado
            </div>
            <div className="mt-1 text-xs text-slate-400 line-through tabular-nums">
              {formatARS(totalRequested)}
            </div>
            <div className="text-xl font-extrabold text-slate-900 tabular-nums">
              {formatARS(totalApproved)}
            </div>
          </div>
        </div>

        {/* Emitted OCs Inline Strip (when already emitted) */}
        {noteHasEmittedPOs && (
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <CheckCircle2 size={16} className="text-emerald-600" />
                Órdenes de Compra emitidas y enviadas a Logística ({emittedPOs.length})
              </div>
              {hasModule('purchase_orders') && onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('purchase_orders')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
                >
                  Abrir módulo OC/OT <ArrowRight size={13} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {emittedPOs.map(po => (
                <div
                  key={po.id}
                  className="bg-white rounded-lg border border-emerald-200/80 px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-ecar-blue">{po.po_number}</div>
                    <div className="text-xs font-bold text-slate-900 truncate">{po.supplier_name}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {(po.items || []).length} ítems · {formatARS(po.total_amount)} · Entrega:{' '}
                      {formatDateAR(po.delivery_date)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActivePOModal(po)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50"
                    >
                      <Eye size={13} /> Ver OC
                    </button>
                    <button
                      type="button"
                      onClick={() => exportPurchaseOrderPdf(po)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700"
                    >
                      <FileDown size={13} /> PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Legacy/Draft OC pending Paso 04 completion */}
        {needsStep04Emission && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="text-xs text-amber-900">
              <strong>Falta emitir la Orden de Compra formal:</strong> los ítems ya fueron aprobados pero aún no tienen proveedor ni fecha de entrega asignados.
            </div>
            <button
              type="button"
              onClick={() => openStep04(selectedNote)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 shrink-0 shadow-xs transition-colors"
            >
              <FileSignature size={14} /> Completar y emitir OC (Paso 04) →
            </button>
          </div>
        )}

        {/* Main Review Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Revisión por ítem</h2>
              <p className="text-xs text-slate-500">
                Con el ojo ves el presupuesto adjunto (y lo descargás). Ajustá cantidad o precio si hace falta: el valor original queda registrado. Rechazar exige motivo.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void exportWeeklyOrderNoteExcel(selectedNote)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-2xs transition-colors"
                title="Descargar Nota de Pedido en Excel corporativo ECAR"
              >
                <FileSpreadsheet size={14} /> Excel
              </button>
              <button
                type="button"
                onClick={() => void exportWeeklyOrderNotePdf(selectedNote)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 shadow-2xs transition-colors"
                title="Descargar o imprimir Nota de Pedido en PDF"
              >
                <FileDown size={14} /> PDF
              </button>
              {!isClosed && pendingItems.length > 0 && (
                <button
                  type="button"
                  disabled={approveAllPending.isPending}
                  onClick={handleApproveAllPending}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 disabled:opacity-50 transition-colors"
                >
                  <CheckCheck size={14} /> Aprobar todos los pendientes ({pendingItems.length})
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1140px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pl-4 pr-2 w-10">N°</th>
                  <th className="py-2.5 px-2.5 min-w-[210px]">Ítem (Logística)</th>
                  <th className="py-2.5 px-2.5 w-32">Presupuestos</th>
                  <th className="py-2.5 px-2.5 w-36">Solicitado</th>
                  <th className="py-2.5 px-2 w-24">Cant. Aprob.</th>
                  <th className="py-2.5 px-2 w-28">Precio Aprob.</th>
                  <th className="py-2.5 px-2.5 w-28 text-right">Subtotal</th>
                  <th className="py-2.5 px-2.5 w-48">Decisión</th>
                  <th className="py-2.5 pl-2 pr-4 min-w-[200px]">Observación de Compras</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((it, idx) => {
                  const edit = itemEdits[it.id] || {
                    approvedQty: Number(it.approved_qty ?? it.requested_qty) || 0,
                    approvedUnitPrice: Number(it.approved_unit_price ?? it.requested_unit_price) || 0,
                    purchaseNotes: it.purchase_notes || '',
                  };
                  const reqSub =
                    (Number(it.requested_qty) || 0) * (Number(it.requested_unit_price) || 0);
                  const liveSub =
                    it.decision === 'rechazado'
                      ? 0
                      : (Number(edit.approvedQty) || 0) * (Number(edit.approvedUnitPrice) || 0);
                  const quotesCount = it.quotes?.length || 0;
                  const isMissingReason = missingReasonItemId === it.id;
                  const isRowLocked = Boolean(it.purchase_order_id) || isClosed;

                  return (
                    <tr
                      key={it.id}
                      className={
                        it.decision === 'rechazado'
                          ? 'bg-rose-50/40'
                          : it.decision === 'aprobado'
                            ? 'bg-emerald-50/25'
                            : 'hover:bg-slate-50/60'
                      }
                    >
                      <td className="py-3 pl-4 pr-2 font-mono text-slate-400 font-semibold align-top">
                        {it.line_number || idx + 1}
                      </td>

                      <td className="py-3 px-2.5 align-top">
                        <div className="font-bold text-slate-900 leading-snug">
                          {it.description}{' '}
                          {it.measure && <span className="font-normal text-slate-500">{it.measure}</span>}
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {ITEM_TYPE_LABELS[it.item_type] || it.item_type}
                          </span>
                          {it.reason && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold">
                              {it.reason}
                            </span>
                          )}
                          {it.priority !== 'normal' && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                it.priority === 'urgente'
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {it.priority}
                            </span>
                          )}
                          {it.purchase_order_number && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-ecar-blue text-[10px] font-mono font-bold">
                              {it.purchase_order_number}
                            </span>
                          )}
                        </div>
                        {it.logistics_notes && (
                          <div className="text-[11px] text-slate-500 mt-1 italic">
                            Nota Logística: {it.logistics_notes}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-2.5 align-top">
                        {quotesCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => openQuoteViewer(it)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-ecar-blue text-xs font-bold hover:bg-blue-100 transition-colors whitespace-nowrap"
                          >
                            <Eye size={13} /> Ver ({quotesCount})
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Sin presupuesto</span>
                        )}
                      </td>

                      <td className="py-3 px-2.5 align-top tabular-nums whitespace-nowrap">
                        <div className="text-slate-600 text-[11px]">
                          {it.requested_qty} {it.unit} &times; {formatARS(it.requested_unit_price)}
                        </div>
                        <div className="font-bold text-slate-900 mt-0.5">{formatARS(reqSub)}</div>
                      </td>

                      <td className="py-3 px-2 align-top">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          disabled={isRowLocked}
                          value={edit.approvedQty}
                          onChange={e =>
                            updateItemEdit(it.id, {
                              approvedQty: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 tabular-nums text-right disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        />
                      </td>

                      <td className="py-3 px-2 align-top">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          disabled={isRowLocked}
                          value={edit.approvedUnitPrice}
                          onChange={e =>
                            updateItemEdit(it.id, {
                              approvedUnitPrice: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 tabular-nums text-right disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        />
                      </td>

                      <td className="py-3 px-2.5 align-top text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatARS(liveSub)}
                      </td>

                      <td className="py-3 px-2.5 align-top">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isRowLocked || decideItem.isPending}
                            onClick={() => handleDecide(it, 'aprobado')}
                            className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors disabled:opacity-50 ${
                              it.decision === 'aprobado'
                                ? 'bg-emerald-600 border-emerald-600 text-white shadow-2xs'
                                : 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            <Check size={13} /> Aprobar
                          </button>
                          <button
                            type="button"
                            disabled={isRowLocked || decideItem.isPending}
                            onClick={() => handleDecide(it, 'rechazado')}
                            className={`flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors disabled:opacity-50 ${
                              it.decision === 'rechazado'
                                ? 'bg-rose-600 border-rose-600 text-white shadow-2xs'
                                : 'bg-white border-rose-200 text-rose-700 hover:bg-rose-50'
                            }`}
                          >
                            <X size={13} /> Rechazar
                          </button>
                        </div>
                      </td>

                      <td className="py-3 pl-2 pr-4 align-top">
                        <input
                          ref={el => {
                            notesInputRefs.current[it.id] = el;
                          }}
                          type="text"
                          disabled={isRowLocked}
                          value={edit.purchaseNotes}
                          onChange={e => updateItemEdit(it.id, { purchaseNotes: e.target.value })}
                          onBlur={() => {
                            if (isRowLocked) return;
                            const trimmed = edit.purchaseNotes.trim();
                            const prev = (it.purchase_notes || '').trim();
                            if (trimmed !== prev && it.decision === 'pendiente') {
                              updateItemNotes
                                .mutateAsync({
                                  noteId: selectedNote.id,
                                  noteCurrentStatus: selectedNote.status,
                                  itemId: it.id,
                                  purchaseNotes: trimmed,
                                  reviewedBy: profile?.full_name || profile?.email || 'Compras',
                                })
                                .then(() => toast.success('Comentario guardado para Logística.'))
                                .catch(() => {});
                            }
                          }}
                          placeholder="Proveedor, marca, estado pendiente o motivo..."
                          className={`w-full px-2.5 py-1.5 rounded-lg border text-xs bg-white disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 ${
                            isMissingReason
                              ? 'border-rose-400 ring-2 ring-rose-200 placeholder:text-rose-400'
                              : 'border-slate-200 focus:ring-ecar-blue/30'
                          }`}
                        />
                        {isMissingReason && (
                          <div className="text-[10px] font-semibold text-rose-600 mt-1 flex items-center gap-1">
                            <AlertCircle size={11} /> Motivo obligatorio para rechazar
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Action Bar */}
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {isClosed ? (
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                <span>
                  Revisión cerrada por <strong>{selectedNote.reviewed_by || 'Compras'}</strong>.
                </span>
              </div>
            ) : (
              <>
                <div className="text-xs text-slate-600">
                  Decididos:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {items.length - pendingItems.length} / {items.length}
                  </strong>{' '}
                  ítems · Monto aprobado:{' '}
                  <strong className="text-emerald-700 tabular-nums">{formatARS(totalApproved)}</strong>
                  {pendingItems.length > 0 && readyToEmitItems.length > 0 && (
                    <span className="ml-2 text-amber-700 font-semibold">
                      · Podés emitir OC de los {readyToEmitItems.length} aprobados y dejar {pendingItems.length} pendiente{pendingItems.length !== 1 ? 's' : ''}.
                    </span>
                  )}
                </div>

                {readyToEmitItems.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => openStep04(selectedNote)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 shadow-xs transition-colors shrink-0"
                  >
                    <FileSignature size={14} />
                    Emitir OC de aprobados ({readyToEmitItems.length}) &rarr;
                  </button>
                ) : approvedItems.length === 0 ? (
                  <button
                    type="button"
                    disabled={pendingItems.length > 0 || finalizeReview.isPending}
                    onClick={handleCloseAllRejected}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-45 disabled:cursor-not-allowed shadow-xs transition-colors shrink-0"
                  >
                    Cerrar y devolver nota a Logística
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-amber-700">
                    Quedan {pendingItems.length} ítem{pendingItems.length !== 1 ? 's' : ''} pendiente{pendingItems.length !== 1 ? 's' : ''} por resolver
                  </span>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ==================== VIEW: PASO 02 — UNIFIED INBOX ====================
  return (
    <div className="space-y-5">
      {noticeBanner}
      <PurchaseOrderDetailModal po={activePOModal} onClose={() => setActivePOModal(null)} />

      <OrderNoteWorkflowStepper currentStep={2} />

      {/* Dark Clinical Banner */}
      <div className="rounded-xl bg-slate-900 text-white p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ecar-blue/25 text-sky-200 border border-sky-400/30">
            Gerencia de Compras · Pedidos
          </span>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Inbox size={22} className="text-sky-300" /> Pedidos
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Todo lo que se le solicita a Compras en un solo lugar: notas semanales de Logística y faltantes derivados de Pedidos de Obra. Desde acá se abre, se revisa y se emite cada orden de compra.
          </p>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => {
            setStatusTab('por_revisar');
            setPage(1);
          }}
          className={`text-left bg-white rounded-xl border p-4 shadow-2xs transition-colors ${
            statusTab === 'por_revisar'
              ? 'border-amber-400 ring-2 ring-amber-100'
              : 'border-amber-200/80 hover:border-amber-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Por revisar</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">{kpis.porRevisar}</div>
          <div className="text-xs text-slate-500 mt-0.5">pedidos recibidos sin abrir</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusTab('en_revision');
            setPage(1);
          }}
          className={`text-left bg-white rounded-xl border p-4 shadow-2xs transition-colors ${
            statusTab === 'en_revision'
              ? 'border-ecar-blue ring-2 ring-blue-100'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">En revisión</div>
          <div className="mt-1 text-2xl font-extrabold text-ecar-blue tabular-nums">{kpis.enRevision}</div>
          <div className="text-xs text-slate-500 mt-0.5">con decisiones a medio cargar</div>
        </button>

        <button
          type="button"
          onClick={() => {
            setStatusTab('cerrados');
            setPage(1);
          }}
          className={`text-left bg-white rounded-xl border p-4 shadow-2xs transition-colors ${
            statusTab === 'cerrados'
              ? 'border-slate-800 ring-2 ring-slate-200'
              : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Cerrados</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{kpis.cerrados}</div>
          <div className="text-xs text-slate-500 mt-0.5">aprobados, parciales o devueltos</div>
        </button>
      </div>

      {/* Main Inbox Table Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Todos · ${inboxNotes.length}` },
                { id: 'por_revisar', label: `Por revisar · ${kpis.porRevisar}` },
                { id: 'en_revision', label: `En revisión · ${kpis.enRevision}` },
                { id: 'cerrados', label: `Cerrados · ${kpis.cerrados}` },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusTab(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  statusTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-semibold">Origen</span>
              <select
                value={originFilter}
                onChange={e => {
                  setOriginFilter(e.target.value as any);
                  setPage(1);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
              >
                <option value="all">Todos</option>
                <option value="nota_semanal">Nota Semanal</option>
                <option value="pedido_obra">Pedido de Obra</option>
              </select>
            </div>

            <div className="relative w-full sm:w-64">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Buscar por código, ítem, obra..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pl-4 pr-3">Pedido</th>
                <th className="py-2.5 px-3">Origen</th>
                <th className="py-2.5 px-3">Obra / Sector</th>
                <th className="py-2.5 px-3">Solicitante</th>
                <th className="py-2.5 px-3 text-center">Ítems</th>
                <th className="py-2.5 px-3 text-center">Presup.</th>
                <th className="py-2.5 px-3 text-right">Monto Est.</th>
                <th className="py-2.5 px-3">Estado</th>
                <th className="py-2.5 pl-3 pr-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-slate-400">
                    Cargando bandeja de pedidos...
                  </td>
                </tr>
              ) : paginatedNotes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-500">
                    No hay pedidos recibidos que coincidan con los filtros actuales.
                  </td>
                </tr>
              ) : (
                paginatedNotes.map(n => {
                  const items = n.items || [];
                  const totalEst = items.reduce(
                    (s, it) => s + (Number(it.requested_qty) || 0) * (Number(it.requested_unit_price) || 0),
                    0
                  );
                  const quotesCount = items.reduce((s, it) => s + (it.quotes?.length || 0), 0);
                  const decidedCount = items.filter(i => i.decision !== 'pendiente').length;
                  const st = STATUS_META[n.status] || STATUS_META.por_revisar;
                  const orig = ORIGIN_META[n.origin_type] || ORIGIN_META.nota_semanal;
                  const pendingItemsCount = items.filter(i => i.decision === 'pendiente').length;
                  const unemittedApprovedCount = items.filter(
                    i => i.decision === 'aprobado' && !i.purchase_order_id
                  ).length;
                  const unresolvedCount = pendingItemsCount + unemittedApprovedCount;
                  const isClosed =
                    n.status === 'devuelta' ||
                    ((n.status === 'aprobada' || n.status === 'parcial') && unresolvedCount === 0);
                  const hasPendingEmission =
                    unemittedApprovedCount > 0 && !hasEmittedPOs(n) && pendingItemsCount === 0;

                  return (
                    <tr key={n.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pl-4 pr-3">
                        <div className="font-mono font-bold text-slate-900">{n.code}</div>
                        <div className="text-[10px] text-slate-400">
                          {formatDateAR(n.sent_at || n.order_date)}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-bold ${orig.badgeClass}`}
                        >
                          {orig.label}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{n.sector_label}</div>
                        <div className="text-[11px] text-slate-500">{n.destination}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-700">{n.requester_name || '—'}</td>
                      <td className="py-3 px-3 text-center tabular-nums">
                        <span className="font-bold text-slate-800">{items.length}</span>
                        {n.status === 'en_revision' && (
                          <div className="text-[10px] text-ecar-blue font-semibold">
                            {decidedCount}/{items.length} rev.
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-center tabular-nums">
                        {quotesCount > 0 ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-ecar-blue font-bold text-[11px]">
                            <Paperclip size={11} /> {quotesCount}
                          </span>
                        ) : (
                          <span className="text-slate-300">0</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatARS(totalEst)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.badgeClass}`}
                          >
                            {st.label}
                          </span>
                          {hasPendingEmission && (
                            <span className="text-[10px] font-bold text-amber-700">
                              Falta emitir OC
                            </span>
                          )}
                          {pendingItemsCount > 0 && (
                            <span className="text-[10px] font-bold text-amber-700">
                              {pendingItemsCount} ítem{pendingItemsCount !== 1 ? 's' : ''} pendiente{pendingItemsCount !== 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openNoteReview(n)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                            isClosed
                              ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                              : 'bg-ecar-blue text-white hover:bg-blue-700 shadow-2xs'
                          }`}
                        >
                          {hasPendingEmission ? (
                            <>Emitir OC</>
                          ) : pendingItemsCount > 0 && hasEmittedPOs(n) ? (
                            <>Resolver pend.</>
                          ) : isClosed ? (
                            <>
                              <Eye size={13} /> Ver
                            </>
                          ) : (
                            <>Revisar</>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <ClinicalPagination
          currentPage={page}
          totalItems={filteredNotes.length}
          pageSize={50}
          onPageChange={setPage}
          itemLabel="pedidos"
        />

        <div className="px-5 py-3 bg-slate-50/70 border-t border-slate-200 text-[11px] text-slate-500">
          Desde acá Compras abre cada pedido, ve los presupuestos adjuntos, decide por ítem y emite las Órdenes de Compra (una por proveedor) directamente hacia Logística.
        </div>
      </div>
    </div>
  );
};
