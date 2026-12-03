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
} from 'lucide-react';
import {
  useWeeklyOrderNotes,
  useDecideOrderNoteItem,
  useApproveAllPendingNoteItems,
  useFinalizeOrderNoteReview,
} from '../hooks/useData';
import { useAuth } from '../contexts/AuthContext';
import type {
  WeeklyOrderNote,
  WeeklyOrderNoteItem,
  WeeklyOrderNoteOrigin,
  WeeklyOrderNoteQuote,
  WeeklyOrderNoteStatus,
} from '../lib/types';
import { ClinicalPagination } from './common/ClinicalPagination';

interface PurchasesInboxModuleProps {
  onNavigate?: (moduleId: string) => void;
}

type LocalItemEdit = {
  approvedQty: number;
  approvedUnitPrice: number;
  purchaseNotes: string;
};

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

export const PurchasesInboxModule: React.FC<PurchasesInboxModuleProps> = ({ onNavigate }) => {
  const { profile } = useAuth();
  const { data: allNotes = [], isLoading } = useWeeklyOrderNotes();

  const decideItem = useDecideOrderNoteItem();
  const approveAllPending = useApproveAllPendingNoteItems();
  const finalizeReview = useFinalizeOrderNoteReview();

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  // Inbox filters
  const [statusTab, setStatusTab] = useState<'all' | 'por_revisar' | 'en_revision' | 'cerrados'>('all');
  const [originFilter, setOriginFilter] = useState<'all' | WeeklyOrderNoteOrigin>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Local edits per item inside Review view
  const [itemEdits, setItemEdits] = useState<Record<string, LocalItemEdit>>({});
  const [missingReasonItemId, setMissingReasonItemId] = useState<string | null>(null);
  const notesInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Quote viewer modal
  const [viewerItem, setViewerItem] = useState<WeeklyOrderNoteItem | null>(null);
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(null);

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

  const handleFinalizeReview = async () => {
    if (!selectedNote) return;
    const items = selectedNote.items || [];
    const pendingCount = items.filter(i => i.decision === 'pendiente').length;
    if (pendingCount > 0) {
      toast.error(`Quedan ${pendingCount} ítems pendientes por decidir.`);
      return;
    }

    try {
      const res = await finalizeReview.mutateAsync({
        note: selectedNote,
        reviewedBy: profile?.full_name || profile?.email || 'Compras',
      });
      if (res.generatedPoId) {
        toast.success(
          `Revisión cerrada (${STATUS_META[res.finalStatus].label}). Se generó la Orden de Compra borrador OC-${selectedNote.code}.`
        );
      } else {
        toast.success(`Revisión cerrada como ${STATUS_META[res.finalStatus].label}.`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Error al cerrar revisión');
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

  // ==================== VIEW: ITEM-BY-ITEM REVIEW (PASO 03) ====================
  if (selectedNote) {
    const items = selectedNote.items || [];
    const isClosed =
      selectedNote.status === 'aprobada' ||
      selectedNote.status === 'parcial' ||
      selectedNote.status === 'devuelta';

    const pendingItems = items.filter(i => i.decision === 'pendiente');
    const approvedItems = items.filter(i => i.decision === 'aprobado');
    const changedApprovedCount = approvedItems.filter(i => i.has_changes).length;
    const rejectedItems = items.filter(i => i.decision === 'rechazado');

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
    const activeQuote =
      viewerItem?.quotes?.find(q => q.id === selectedQuoteId) || viewerItem?.quotes?.[0] || null;

    return (
      <div className="space-y-5">
        {noticeBanner}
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

        {/* Main Review Card */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Revisión por ítem</h2>
              <p className="text-xs text-slate-500">
                Con el ojo ves el presupuesto adjunto (y lo descargás). Ajustá cantidad o precio si hace falta: el valor original queda registrado. Rechazar exige motivo.
              </p>
            </div>
            {!isClosed && pendingItems.length > 0 && (
              <button
                type="button"
                disabled={approveAllPending.isPending}
                onClick={handleApproveAllPending}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 disabled:opacity-50 shrink-0 transition-colors"
              >
                <CheckCheck size={14} /> Aprobar todos los pendientes ({pendingItems.length})
              </button>
            )}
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
                          {it.decision === 'pendiente' && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold">
                              Pendiente
                            </span>
                          )}
                          {it.decision === 'aprobado' && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              {it.has_changes ? 'Aprobado c/ cambios' : 'Aprobado'}
                            </span>
                          )}
                          {it.decision === 'rechazado' && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                              Rechazado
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
                          disabled={isClosed}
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
                          disabled={isClosed}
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
                            disabled={isClosed || decideItem.isPending}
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
                            disabled={isClosed || decideItem.isPending}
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
                          disabled={isClosed}
                          value={edit.purchaseNotes}
                          onChange={e => updateItemEdit(it.id, { purchaseNotes: e.target.value })}
                          placeholder="Proveedor, marca, aclaración o motivo..."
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
              <>
                <div className="flex items-center gap-2 text-xs text-slate-700">
                  <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                  <span>
                    Revisión cerrada por <strong>{selectedNote.reviewed_by || 'Compras'}</strong>.{' '}
                    {selectedNote.generated_po_id && (
                      <>
                        Orden de Compra borrador generada: <strong>OC-{selectedNote.code}</strong>.
                      </>
                    )}
                  </span>
                </div>
                {selectedNote.generated_po_id && onNavigate && (
                  <button
                    type="button"
                    onClick={() => onNavigate('purchase_orders')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 transition-colors shrink-0"
                  >
                    Ir a Órdenes de Compra <ArrowRight size={14} />
                  </button>
                )}
              </>
            ) : (
              <>
                <div className="text-xs text-slate-600">
                  Decididos:{' '}
                  <strong className="text-slate-900 tabular-nums">
                    {items.length - pendingItems.length} / {items.length}
                  </strong>{' '}
                  ítems · Monto aprobado actual:{' '}
                  <strong className="text-emerald-700 tabular-nums">{formatARS(totalApproved)}</strong>
                </div>
                <button
                  type="button"
                  disabled={pendingItems.length > 0 || finalizeReview.isPending}
                  onClick={handleFinalizeReview}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed shadow-xs transition-colors shrink-0"
                >
                  <CheckCircle2 size={14} />
                  {finalizeReview.isPending
                    ? 'Cerrando revisión...'
                    : 'Cerrar revisión y pasar aprobados a OC'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Quote Preview Modal */}
        {viewerItem && activeQuote && (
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

              {/* Quote selector tabs if multiple */}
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

              {/* Metadata + actions */}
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

              {/* Preview Area */}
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
        )}
      </div>
    );
  }

  // ==================== VIEW: UNIFIED INBOX (PASO 02) ====================
  return (
    <div className="space-y-5">
      {noticeBanner}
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
            Todo lo que se le solicita a Compras en un solo lugar: notas semanales de Logística y faltantes derivados de Pedidos de Obra. Desde acá se abre, se revisa y se resuelve cada pedido.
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
                  const isClosed =
                    n.status === 'aprobada' || n.status === 'parcial' || n.status === 'devuelta';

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
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.badgeClass}`}
                        >
                          {st.label}
                        </span>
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
                          {isClosed ? (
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
          Desde acá Compras abre cada pedido, ve los presupuestos adjuntos y lo revisa por ítem. Los faltantes que Logística derive desde &ldquo;Pedidos de Obra&rdquo; también caen en esta lista (origen: Pedido de Obra).
        </div>
      </div>
    </div>
  );
};
