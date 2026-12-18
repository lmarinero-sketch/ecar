import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardList,
  Plus,
  Search,
  Paperclip,
  Send,
  Save,
  Trash2,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Upload,
  ExternalLink,
  X,
  Eye,
  ArrowRight,
  Package,
  FileSignature,
  FileDown,
  FileSpreadsheet,
} from 'lucide-react';
import {
  useWeeklyOrderNotes,
  useCreateWeeklyOrderNote,
  useSaveWeeklyOrderNoteDraft,
  useSendWeeklyOrderNote,
  useDeleteWeeklyOrderNote,
  useUploadOrderNoteQuote,
  useDeleteOrderNoteQuote,
  useProjects,
  useInventoryItems,
} from '../hooks/useData';
import { useAuth } from '../contexts/AuthContext';
import type {
  PurchaseOrder,
  WeeklyOrderNote,
  WeeklyOrderNoteItem,
  WeeklyOrderNoteItemPriority,
  WeeklyOrderNoteItemType,
  WeeklyOrderNoteQuote,
  WeeklyOrderNoteStatus,
} from '../lib/types';
import { ClinicalPagination } from './common/ClinicalPagination';
import { PurchaseOrderDetailModal } from './common/PurchaseOrderDetailModal';
import { OrderNoteWorkflowStepper } from './common/OrderNoteWorkflowStepper';
import { exportPurchaseOrderPdf } from '../lib/orderPdfExport';
import { exportWeeklyOrderNoteExcel, exportWeeklyOrderNotePdf } from '../lib/weeklyOrderNoteExport';

const LOCAL_DRAFT_STORAGE_KEY = 'ecar_weekly_order_note_unsaved_draft_v1';

interface WeeklyOrderNotesModuleProps {
  onNavigate?: (moduleId: string) => void;
}

type DraftRow = {
  id: string;
  inventory_item_id: string | null;
  description: string;
  measure: string;
  item_type: WeeklyOrderNoteItemType;
  requested_qty: number;
  unit: string;
  requested_unit_price: number;
  priority: WeeklyOrderNoteItemPriority;
  reason: string;
  logistics_notes: string;
  quotes: WeeklyOrderNoteQuote[];
};

const STATUS_META: Record<
  WeeklyOrderNoteStatus,
  { label: string; badgeClass: string }
> = {
  borrador: {
    label: 'Borrador',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  por_revisar: {
    label: 'Por revisar',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  en_revision: {
    label: 'En revisión',
    badgeClass: 'bg-blue-50 text-ecar-blue border-blue-200',
  },
  aprobada: {
    label: 'Aprobada',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  parcial: {
    label: 'Aprobada parcial',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  },
  devuelta: {
    label: 'Devuelta',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

const ITEM_TYPE_LABELS: Record<WeeklyOrderNoteItemType, string> = {
  insumo: 'Insumo',
  material: 'Material',
  herramienta: 'Herramienta',
  servicio: 'Servicio',
};

const REASON_OPTIONS = [
  'Bajo stock',
  'Reposición semanal',
  'Obra en curso',
  'Mantenimiento',
  'Servicio programado',
  'Urgencia operativa',
  'Otro',
];

const UNIT_OPTIONS = ['u', 'caja', 'kg', 'm', 'lt', 'bolsa', 'par', 'rollo', 'kit', 'pack'];

function formatARS(value: number): string {
  return `$ ${Math.round(value || 0).toLocaleString('es-AR')}`;
}

function getMondayAndSunday() {
  const now = new Date();
  const day = now.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return {
    today: fmt(now),
    weekFrom: fmt(monday),
    weekTo: fmt(sunday),
  };
}

function createEmptyRow(): DraftRow {
  return {
    id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    inventory_item_id: null,
    description: '',
    measure: '',
    item_type: 'insumo',
    requested_qty: 1,
    unit: 'u',
    requested_unit_price: 0,
    priority: 'normal',
    reason: 'Bajo stock',
    logistics_notes: '',
    quotes: [],
  };
}

function formatDateAR(iso?: string | null): string {
  if (!iso) return '—';
  const clean = iso.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

type PendingNoteItemInfo = {
  item: WeeklyOrderNoteItem;
  requestedQty: number;
  boughtQty: number;
  pendingQty: number;
  statusLabel: string;
};

function getPendingItemsForNote(note: WeeklyOrderNote): PendingNoteItemInfo[] {
  if (note.status === 'borrador') return [];
  const items = note.items || [];
  const list: PendingNoteItemInfo[] = [];

  for (const it of items) {
    const reqQty = Number(it.requested_qty) || 0;
    const appQty = Number(it.approved_qty ?? reqQty) || 0;

    if (it.decision === 'pendiente') {
      list.push({
        item: it,
        requestedQty: reqQty,
        boughtQty: 0,
        pendingQty: reqQty,
        statusLabel: 'Pendiente en Compras',
      });
    } else if (it.decision === 'aprobado' && !it.purchase_order_id) {
      list.push({
        item: it,
        requestedQty: reqQty,
        boughtQty: 0,
        pendingQty: appQty > 0 ? appQty : reqQty,
        statusLabel: 'Aprobado · Falta emitir OC',
      });
    } else if (it.decision === 'aprobado' && it.purchase_order_id && appQty + 0.0001 < reqQty) {
      list.push({
        item: it,
        requestedQty: reqQty,
        boughtQty: appQty,
        pendingQty: Number((reqQty - appQty).toFixed(2)),
        statusLabel: 'Compra parcial (saldo pendiente)',
      });
    }
  }
  return list;
}

export const WeeklyOrderNotesModule: React.FC<WeeklyOrderNotesModuleProps> = ({
  onNavigate,
}) => {
  const { profile, hasModule } = useAuth();
  const { data: notes = [], isLoading, refetch } = useWeeklyOrderNotes();
  const { data: projects = [] } = useProjects();
  const { data: inventoryItems = [] } = useInventoryItems();

  const createNote = useCreateWeeklyOrderNote();
  const saveDraft = useSaveWeeklyOrderNoteDraft();
  const sendNote = useSendWeeklyOrderNote();
  const deleteNote = useDeleteWeeklyOrderNote();
  const uploadQuote = useUploadOrderNoteQuote();
  const deleteQuote = useDeleteOrderNoteQuote();

  // View state
  const [view, setView] = useState<'list' | 'editor' | 'result'>('list');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);

  // List filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'borrador' | 'en_compras' | 'con_pendientes' | 'cerradas'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  // Editor state
  const defaults = useMemo(() => getMondayAndSunday(), []);
  const [header, setHeader] = useState({
    project_id: '' as string,
    sector_label: 'LOGÍSTICA / PAÑOL',
    week_from: defaults.weekFrom,
    week_to: defaults.weekTo,
    order_date: defaults.today,
    requester_name: profile?.full_name || '',
    foreman_name: '',
    destination: 'Pañol Central',
    notes: '',
  });
  const [rows, setRows] = useState<DraftRow[]>([createEmptyRow()]);
  const [deletedItemIds, setDeletedItemIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Quotes modal state
  const [quoteModalItemId, setQuoteModalItemId] = useState<string | null>(null);
  const [quoteFile, setQuoteFile] = useState<File | null>(null);
  const [quoteSupplier, setQuoteSupplier] = useState('');
  const [quoteAmount, setQuoteAmount] = useState('');

  // Inline OC viewer modal
  const [activePOModal, setActivePOModal] = useState<PurchaseOrder | null>(null);

  // Optional stock catalog picker modal (never auto-opens)
  const [showStockPicker, setShowStockPicker] = useState(false);
  const [stockSearch, setStockSearch] = useState('');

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

  // Fresh active note from query cache
  const activeNote: WeeklyOrderNote | null = useMemo(
    () => (activeNoteId ? notes.find(n => n.id === activeNoteId) || null : null),
    [notes, activeNoteId]
  );

  // Keep quotes synced inside editor rows when query refreshes
  const syncedRows = useMemo(() => {
    if (!activeNote?.items) return rows;
    const byId = new Map(activeNote.items.map(it => [it.id, it.quotes || []]));
    return rows.map(r => (byId.has(r.id) ? { ...r, quotes: byId.get(r.id)! } : r));
  }, [rows, activeNote]);

  // KPIs for list view
  const kpis = useMemo(() => {
    const borradores = notes.filter(n => n.status === 'borrador').length;
    const enCompras = notes.filter(n => n.status === 'por_revisar' || n.status === 'en_revision').length;
    const conPendientes = notes.filter(n => getPendingItemsForNote(n).length > 0).length;
    const cerradas = notes.filter(
      n =>
        (n.status === 'aprobada' || n.status === 'parcial' || n.status === 'devuelta') &&
        getPendingItemsForNote(n).length === 0
    ).length;
    return { borradores, enCompras, conPendientes, cerradas };
  }, [notes]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter(n => {
      if (statusFilter === 'borrador' && n.status !== 'borrador') return false;
      if (statusFilter === 'en_compras' && n.status !== 'por_revisar' && n.status !== 'en_revision') {
        return false;
      }
      if (statusFilter === 'con_pendientes' && getPendingItemsForNote(n).length === 0) {
        return false;
      }
      if (
        statusFilter === 'cerradas' &&
        ((n.status !== 'aprobada' && n.status !== 'parcial' && n.status !== 'devuelta') ||
          getPendingItemsForNote(n).length > 0)
      ) {
        return false;
      }
      if (!q) return true;
      const inItems = (n.items || []).some(it =>
        `${it.description} ${it.measure || ''}`.toLowerCase().includes(q)
      );
      return (
        n.code.toLowerCase().includes(q) ||
        n.sector_label.toLowerCase().includes(q) ||
        n.requester_name.toLowerCase().includes(q) ||
        (n.destination || '').toLowerCase().includes(q) ||
        inItems
      );
    });
  }, [notes, statusFilter, search]);

  const paginatedNotes = useMemo(() => {
    const start = (page - 1) * 50;
    return filteredNotes.slice(start, start + 50);
  }, [filteredNotes, page]);

  // Open new draft (auto-restores unsaved local backup if present)
  const handleStartNewNote = () => {
    const d = getMondayAndSunday();
    setActiveNoteId(null);
    setDeletedItemIds([]);
    try {
      const savedRaw = localStorage.getItem(LOCAL_DRAFT_STORAGE_KEY);
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        if (parsed?.header && Array.isArray(parsed?.rows) && parsed.rows.length > 0) {
          setHeader(parsed.header);
          setRows(parsed.rows);
          setView('editor');
          toast.success('Se recuperó tu borrador local no guardado.');
          return;
        }
      }
    } catch {
      // ignore malformed draft
    }
    setHeader({
      project_id: '',
      sector_label: 'LOGÍSTICA / PAÑOL',
      week_from: d.weekFrom,
      week_to: d.weekTo,
      order_date: d.today,
      requester_name: profile?.full_name || '',
      foreman_name: '',
      destination: 'Pañol Central',
      notes: '',
    });
    setRows([createEmptyRow()]);
    setView('editor');
  };

  // Persist unsaved new draft automatically in localStorage so closing tab never loses work
  useEffect(() => {
    if (view !== 'editor' || activeNoteId) return;
    const hasContent = rows.some(r => r.description.trim() !== '');
    if (!hasContent) return;
    try {
      localStorage.setItem(LOCAL_DRAFT_STORAGE_KEY, JSON.stringify({ header, rows }));
    } catch {
      // ignore quota errors
    }
  }, [view, activeNoteId, header, rows]);

  // Open existing draft for editing
  const handleEditDraft = (note: WeeklyOrderNote) => {
    setActiveNoteId(note.id);
    setHeader({
      project_id: note.project_id || '',
      sector_label: note.sector_label || 'LOGÍSTICA / PAÑOL',
      week_from: note.week_from || defaults.weekFrom,
      week_to: note.week_to || defaults.weekTo,
      order_date: note.order_date || defaults.today,
      requester_name: note.requester_name || profile?.full_name || '',
      foreman_name: note.foreman_name || '',
      destination: note.destination || 'Pañol Central',
      notes: note.notes || '',
    });
    const mapped: DraftRow[] = (note.items || []).map(it => ({
      id: it.id,
      inventory_item_id: it.inventory_item_id || null,
      description: it.description,
      measure: it.measure || '',
      item_type: it.item_type || 'insumo',
      requested_qty: Number(it.requested_qty) || 1,
      unit: it.unit || 'u',
      requested_unit_price: Number(it.requested_unit_price) || 0,
      priority: it.priority || 'normal',
      reason: it.reason || 'Bajo stock',
      logistics_notes: it.logistics_notes || '',
      quotes: it.quotes || [],
    }));
    setRows(mapped.length > 0 ? mapped : [createEmptyRow()]);
    setDeletedItemIds([]);
    setView('editor');
  };

  const handleOpenResult = (note: WeeklyOrderNote) => {
    setActiveNoteId(note.id);
    setView('result');
  };

  // Persist draft and return { noteId, persistedItems }
  const persistCurrentDraft = async (): Promise<{
    noteId: string;
    items: WeeklyOrderNoteItem[];
  } | null> => {
    const validRows = syncedRows.filter(r => r.description.trim() !== '');
    if (validRows.length === 0) {
      toast.error('Cargá al menos un ítem con descripción antes de guardar.');
      return null;
    }

    setIsSaving(true);
    try {
      let currentId = activeNoteId;
      const headerPayload: Partial<WeeklyOrderNote> = {
        project_id: header.project_id || null,
        sector_label: header.sector_label.trim() || 'LOGÍSTICA / PAÑOL',
        week_from: header.week_from || null,
        week_to: header.week_to || null,
        order_date: header.order_date || defaults.today,
        requester_name: header.requester_name.trim() || profile?.full_name || 'Logística',
        foreman_name: header.foreman_name.trim() || null,
        destination: header.destination.trim() || 'Pañol Central',
        notes: header.notes.trim() || null,
      };

      const itemPayload = validRows.map(r => ({
        id: r.id,
        inventory_item_id: r.inventory_item_id,
        description: r.description.trim(),
        measure: r.measure.trim() || null,
        item_type: r.item_type,
        requested_qty: Number(r.requested_qty) || 1,
        unit: r.unit.trim() || 'u',
        requested_unit_price: Number(r.requested_unit_price) || 0,
        priority: r.priority,
        reason: r.reason.trim() || null,
        logistics_notes: r.logistics_notes.trim() || null,
      }));

      if (!currentId) {
        const created = await createNote.mutateAsync({
          note: {
            ...headerPayload,
            origin_type: 'nota_semanal',
            status: 'borrador',
            created_by: profile?.full_name || profile?.email || 'Logística',
          },
          items: itemPayload,
        });
        currentId = created.id;
        setActiveNoteId(created.id);
        try {
          localStorage.removeItem(LOCAL_DRAFT_STORAGE_KEY);
        } catch {
          // ignore
        }
      } else {
        await saveDraft.mutateAsync({
          noteId: currentId,
          header: headerPayload,
          items: itemPayload,
          deletedItemIds,
        });
        setDeletedItemIds([]);
      }

      const refetched = await refetch();
      const freshNote = (refetched.data || []).find(n => n.id === currentId);
      const freshItems = freshNote?.items || [];
      if (freshItems.length > 0) {
        setRows(
          freshItems.map(it => ({
            id: it.id,
            inventory_item_id: it.inventory_item_id || null,
            description: it.description,
            measure: it.measure || '',
            item_type: it.item_type || 'insumo',
            requested_qty: Number(it.requested_qty) || 1,
            unit: it.unit || 'u',
            requested_unit_price: Number(it.requested_unit_price) || 0,
            priority: it.priority || 'normal',
            reason: it.reason || 'Bajo stock',
            logistics_notes: it.logistics_notes || '',
            quotes: it.quotes || [],
          }))
        );
      }

      return { noteId: currentId, items: freshItems };
    } catch (err: any) {
      toast.error(err?.message || 'Error al guardar el borrador');
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDraftClick = async () => {
    const res = await persistCurrentDraft();
    if (res) {
      toast.success('Borrador guardado correctamente.');
    }
  };

  const handleSendToPurchases = async () => {
    const res = await persistCurrentDraft();
    if (!res) return;

    try {
      setIsSaving(true);
      await sendNote.mutateAsync(res.noteId);
      await refetch();
      toast.success('Nota enviada a Gerencia de Compras (Bandeja de Pedidos).');
      setView('result');
    } catch (err: any) {
      toast.error(err?.message || 'Error al enviar la nota a Compras');
    } finally {
      setIsSaving(false);
    }
  };

  // Open quote modal: if item is unsaved, persist draft first to obtain real DB item_id
  const handleOpenQuoteModal = async (rowIndex: number) => {
    const row = syncedRows[rowIndex];
    if (!row.description.trim()) {
      toast.error('Completá la descripción del ítem antes de adjuntar un presupuesto.');
      return;
    }

    if (!activeNoteId || row.id.startsWith('temp-')) {
      const saved = await persistCurrentDraft();
      if (!saved) return;
      const targetItem = saved.items[rowIndex] || saved.items.find(i => i.description === row.description.trim());
      if (!targetItem) {
        toast.error('No se pudo vincular el ítem guardado.');
        return;
      }
      setQuoteModalItemId(targetItem.id);
    } else {
      setQuoteModalItemId(row.id);
    }
    setQuoteFile(null);
    setQuoteSupplier('');
    setQuoteAmount('');
  };

  const handleUploadQuote = async () => {
    if (!activeNoteId || !quoteModalItemId || !quoteFile) {
      toast.error('Seleccioná un archivo PDF, imagen o Excel.');
      return;
    }
    try {
      await uploadQuote.mutateAsync({
        noteId: activeNoteId,
        itemId: quoteModalItemId,
        file: quoteFile,
        supplierName: quoteSupplier,
        quotedAmount: quoteAmount ? Number(quoteAmount) : null,
        uploadedBy: profile?.full_name || profile?.email || 'Logística',
      });
      toast.success('Presupuesto adjuntado.');
      setQuoteFile(null);
      setQuoteSupplier('');
      setQuoteAmount('');
    } catch (err: any) {
      toast.error(err?.message || 'Error al subir presupuesto');
    }
  };

  const handleRemoveQuote = async (q: WeeklyOrderNoteQuote) => {
    try {
      await deleteQuote.mutateAsync({ id: q.id, storage_path: q.storage_path });
      toast.success('Presupuesto eliminado.');
    } catch (err: any) {
      toast.error(err?.message || 'Error al eliminar presupuesto');
    }
  };

  const handleDeleteNote = async (note: WeeklyOrderNote) => {
    if (!window.confirm(`¿Eliminar el borrador ${note.code}? Esta acción no se puede deshacer.`)) {
      return;
    }
    try {
      await deleteNote.mutateAsync(note.id);
      toast.success(`Borrador ${note.code} eliminado.`);
    } catch (err: any) {
      toast.error(err?.message || 'Error al eliminar borrador');
    }
  };

  const updateRow = (idx: number, patch: Partial<DraftRow>) => {
    setRows(prev => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const handleDescriptionChange = (idx: number, val: string) => {
    updateRow(idx, { description: val, inventory_item_id: null });
  };

  const handleAddFromStock = (it: (typeof inventoryItems)[number]) => {
    const newRow: DraftRow = {
      id: `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      inventory_item_id: it.id,
      description: it.name,
      measure: it.measure || '',
      item_type: it.is_tool
        ? 'herramienta'
        : it.category === 'material'
          ? 'material'
          : 'insumo',
      requested_qty: 1,
      unit: it.unit || 'u',
      requested_unit_price: Number(it.unit_cost) || 0,
      priority: 'normal',
      reason: 'Bajo stock',
      logistics_notes: '',
      quotes: [],
    };
    setRows(prev => {
      if (prev.length === 1 && !prev[0].description.trim()) {
        return [newRow];
      }
      return [...prev, newRow];
    });
    setShowStockPicker(false);
    setStockSearch('');
    toast.success(`Ítem "${it.name}" agregado desde Pañol.`);
  };

  const removeRow = (idx: number) => {
    const target = syncedRows[idx];
    if (target && !target.id.startsWith('temp-')) {
      setDeletedItemIds(prev => [...prev, target.id]);
    }
    setRows(prev => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length > 0 ? next : [createEmptyRow()];
    });
  };

  const editorTotals = useMemo(() => {
    const totalAmount = syncedRows.reduce(
      (sum, r) => sum + (Number(r.requested_qty) || 0) * (Number(r.requested_unit_price) || 0),
      0
    );
    const totalQuotes = syncedRows.reduce((sum, r) => sum + (r.quotes?.length || 0), 0);
    const validItemsCount = syncedRows.filter(r => r.description.trim() !== '').length;
    return { totalAmount, totalQuotes, validItemsCount };
  }, [syncedRows]);

  const quoteModalItem = useMemo(
    () => syncedRows.find(r => r.id === quoteModalItemId) || null,
    [syncedRows, quoteModalItemId]
  );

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
        <XCircle size={15} className="text-rose-400 shrink-0" />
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

  // ==================== VIEW: EDITOR (PASO 01) ====================
  if (view === 'editor') {
    return (
      <div className="space-y-5">
        {noticeBanner}
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView('list')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft size={14} /> Volver al listado
          </button>
          <div className="text-xs text-slate-500">
            ECAR &rsaquo; Ger. Logística &rsaquo; <span className="font-semibold text-slate-800">Nota de Pedido Semanal</span>
          </div>
        </div>

        <OrderNoteWorkflowStepper currentStep={1} />

        {/* Clinical Dark Banner (matching reference workflow) */}
        <div className="rounded-xl bg-slate-900 text-white p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ecar-blue/25 text-sky-200 border border-sky-400/30">
              Gerencia de Logística · Nota de Pedido
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Nota de Pedido Semanal</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Logística carga una sola vez los materiales, insumos, herramientas y servicios de la semana, adjunta los presupuestos de proveedores por ítem y la envía a Compras.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200">
              {activeNote?.code || 'NP-NUEVA'}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold">
              Borrador
            </span>
          </div>
        </div>

        {/* Header Form */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Obra / Sector
              </label>
              <input
                type="text"
                value={header.sector_label}
                onChange={e => setHeader(h => ({ ...h, sector_label: e.target.value }))}
                placeholder="Ej. METALÚRGICA / LOGÍSTICA"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Vincular Obra (opcional)
              </label>
              <select
                value={header.project_id}
                onChange={e => {
                  const pid = e.target.value;
                  const proj = projects.find(p => p.id === pid);
                  setHeader(h => ({
                    ...h,
                    project_id: pid,
                    sector_label: proj ? proj.name.toUpperCase() : h.sector_label,
                  }));
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              >
                <option value="">— Sin obra específica —</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Semana del
              </label>
              <input
                type="date"
                value={header.week_from}
                onChange={e => setHeader(h => ({ ...h, week_from: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              />
            </div>

            <div className="md:col-span-1">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Al
              </label>
              <input
                type="date"
                value={header.week_to}
                onChange={e => setHeader(h => ({ ...h, week_to: e.target.value }))}
                className="w-full px-2 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Fecha de pedido
              </label>
              <input
                type="date"
                value={header.order_date}
                onChange={e => setHeader(h => ({ ...h, order_date: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Solicitante
              </label>
              <input
                type="text"
                value={header.requester_name}
                onChange={e => setHeader(h => ({ ...h, requester_name: e.target.value }))}
                placeholder="Nombre del solicitante"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Responsable / Capataz
              </label>
              <input
                type="text"
                value={header.foreman_name}
                onChange={e => setHeader(h => ({ ...h, foreman_name: e.target.value }))}
                placeholder="[A completar]"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500 mb-1">
                Destino de la compra
              </label>
              <input
                type="text"
                value={header.destination}
                onChange={e => setHeader(h => ({ ...h, destination: e.target.value }))}
                placeholder="Ej. Pañol Central / Obra"
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
              />
            </div>
          </div>
        </div>

        {/* Editable Items Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Ítems solicitados ({editorTotals.validItemsCount})
              </h2>
              <p className="text-xs text-slate-500">
                Cantidades estimadas para toda la semana. Con el clip adjuntás uno o más presupuestos de proveedor por ítem (PDF, imagen, Excel).
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setStockSearch('');
                  setShowStockPicker(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors"
                title="Opcional: buscar un artículo existente en Pañol"
              >
                <Package size={14} /> Desde stock Pañol
              </button>
              <button
                type="button"
                onClick={() => setRows(prev => [...prev, createEmptyRow()])}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-800 text-xs font-bold hover:bg-slate-50 transition-colors"
              >
                <Plus size={14} /> Agregar ítem
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[1180px]">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pl-4 pr-2 w-10">N°</th>
                  <th className="py-2.5 px-2 min-w-[210px]">Material / Insumo / Herramienta</th>
                  <th className="py-2.5 px-2 w-24">Medida</th>
                  <th className="py-2.5 px-2 w-28">Tipo</th>
                  <th className="py-2.5 px-2 w-20">Cant.</th>
                  <th className="py-2.5 px-2 w-20">Unidad</th>
                  <th className="py-2.5 px-2 w-28">Precio Unit. Ref.</th>
                  <th className="py-2.5 px-2 w-24">Prioridad</th>
                  <th className="py-2.5 px-2 w-32">Motivo</th>
                  <th className="py-2.5 px-2 min-w-[130px]">Observación</th>
                  <th className="py-2.5 px-2 w-28">Presupuestos</th>
                  <th className="py-2.5 px-2 w-28 text-right">Subtotal</th>
                  <th className="py-2.5 pl-1 pr-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {syncedRows.map((row, idx) => {
                  const subtotal = (Number(row.requested_qty) || 0) * (Number(row.requested_unit_price) || 0);
                  const quotesCount = row.quotes?.length || 0;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2.5 pl-4 pr-2 font-mono text-slate-400 font-semibold">
                        {idx + 1}
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          autoComplete="off"
                          value={row.description}
                          onChange={e => handleDescriptionChange(idx, e.target.value)}
                          placeholder="Escribir producto, insumo, repuesto o servicio..."
                          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 focus:border-ecar-blue"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.measure}
                          onChange={e => updateRow(idx, { measure: e.target.value })}
                          placeholder='2 1/2, 7"...'
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <select
                          value={row.item_type}
                          onChange={e =>
                            updateRow(idx, { item_type: e.target.value as WeeklyOrderNoteItemType })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        >
                          <option value="insumo">Insumo</option>
                          <option value="material">Material</option>
                          <option value="herramienta">Herramienta</option>
                          <option value="servicio">Servicio</option>
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0.01}
                          step="any"
                          value={row.requested_qty}
                          onChange={e =>
                            updateRow(idx, { requested_qty: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <select
                          value={row.unit}
                          onChange={e => updateRow(idx, { unit: e.target.value })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        >
                          {UNIT_OPTIONS.map(u => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={row.requested_unit_price}
                          onChange={e =>
                            updateRow(idx, {
                              requested_unit_price: Math.max(0, Number(e.target.value)),
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <select
                          value={row.priority}
                          onChange={e =>
                            updateRow(idx, {
                              priority: e.target.value as WeeklyOrderNoteItemPriority,
                            })
                          }
                          className={`w-full px-2 py-1.5 rounded-lg border text-xs font-semibold bg-white focus:outline-none focus:ring-2 focus:ring-ecar-blue/30 ${
                            row.priority === 'urgente'
                              ? 'border-rose-300 text-rose-700'
                              : row.priority === 'alta'
                                ? 'border-amber-300 text-amber-700'
                                : 'border-slate-200 text-slate-700'
                          }`}
                        >
                          <option value="normal">Normal</option>
                          <option value="alta">Alta</option>
                          <option value="urgente">Urgente</option>
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <select
                          value={row.reason}
                          onChange={e => updateRow(idx, { reason: e.target.value })}
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        >
                          {REASON_OPTIONS.map(r => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          value={row.logistics_notes}
                          onChange={e => updateRow(idx, { logistics_notes: e.target.value })}
                          placeholder="Uso, tarea..."
                          className="w-full px-2 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                        />
                      </td>
                      <td className="py-2 px-2">
                        <button
                          type="button"
                          onClick={() => handleOpenQuoteModal(idx)}
                          disabled={isSaving}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
                            quotesCount > 0
                              ? 'bg-blue-50 border-blue-200 text-ecar-blue hover:bg-blue-100'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <Paperclip size={13} />
                          {quotesCount > 0 ? `${quotesCount} adj.` : 'Adjuntar'}
                        </button>
                      </td>
                      <td className="py-2 px-2 text-right font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatARS(subtotal)}
                      </td>
                      <td className="py-2 pl-1 pr-3 text-right">
                        <button
                          type="button"
                          onClick={() => removeRow(idx)}
                          title="Quitar fila"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Sticky Footer Summary & Actions */}
          <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <div>
                <span className="text-slate-500">Total estimado:</span>{' '}
                <span className="text-base font-extrabold text-slate-900 tabular-nums">
                  {formatARS(editorTotals.totalAmount)}
                </span>
              </div>
              <span className="text-slate-300">|</span>
              <div className="text-slate-600">
                <span className="font-bold text-slate-900">{editorTotals.validItemsCount}</span> ítems ·{' '}
                <span className="font-bold text-ecar-blue">{editorTotals.totalQuotes}</span> presupuestos adjuntos
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveDraftClick}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-bold hover:bg-slate-100 disabled:opacity-50 transition-colors"
              >
                <Save size={14} /> Guardar Borrador
              </button>
              <button
                type="button"
                disabled={isSaving || editorTotals.validItemsCount === 0}
                onClick={handleSendToPurchases}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50 shadow-xs transition-colors"
              >
                <Send size={14} /> Enviar a Compras
              </button>
            </div>
          </div>
        </div>

        {/* Quote Attachments Modal */}
        {quoteModalItemId && quoteModalItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
            <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Paperclip size={15} className="text-ecar-blue" />
                    Presupuestos adjuntos
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 truncate max-w-md">
                    {quoteModalItem.description} {quoteModalItem.measure ? `(${quoteModalItem.measure})` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setQuoteModalItemId(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                {/* Existing quotes */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Archivos cargados ({quoteModalItem.quotes.length})
                  </div>
                  {quoteModalItem.quotes.length === 0 ? (
                    <div className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-lg">
                      Todavía no hay presupuestos adjuntos para este ítem.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
                      {quoteModalItem.quotes.map(q => (
                        <div
                          key={q.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white hover:bg-slate-50"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-800 truncate flex items-center gap-1.5">
                              <FileText size={13} className="text-ecar-blue shrink-0" />
                              <span className="truncate">{q.file_name}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                              {q.supplier_name && <span>Proveedor: {q.supplier_name}</span>}
                              {q.quoted_amount != null && (
                                <span className="font-semibold text-slate-700 tabular-nums">
                                  {formatARS(q.quoted_amount)}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={q.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-ecar-blue hover:bg-blue-50"
                              title="Abrir archivo"
                            >
                              <ExternalLink size={13} />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleRemoveQuote(q)}
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                              title="Eliminar"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Upload new quote */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="text-xs font-bold text-slate-800">Adjuntar nuevo presupuesto</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Proveedor (opcional)
                      </label>
                      <input
                        type="text"
                        value={quoteSupplier}
                        onChange={e => setQuoteSupplier(e.target.value)}
                        placeholder="Ej. Ferretería San Juan"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                        Monto cotizado $ (opcional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={quoteAmount}
                        onChange={e => setQuoteAmount(e.target.value)}
                        placeholder="0"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 tabular-nums"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                      Archivo (PDF, imagen o Excel)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,image/*,.xls,.xlsx,.csv"
                      onChange={e => setQuoteFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-ecar-blue/10 file:text-ecar-blue hover:file:bg-ecar-blue/20"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!quoteFile || uploadQuote.isPending}
                      onClick={handleUploadQuote}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      <Upload size={13} />
                      {uploadQuote.isPending ? 'Subiendo...' : 'Subir presupuesto'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Optional Stock Catalog Picker Modal */}
        {showStockPicker && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
            onClick={() => setShowStockPicker(false)}
          >
            <div
              className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden"
              onClick={e => e.stopPropagation()}
            >
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Package size={15} className="text-ecar-blue" /> Agregar desde stock Pañol
                  </h3>
                  <p className="text-xs text-slate-500">
                    Opcional: seleccioná un artículo existente para precargar medida, unidad y costo de referencia.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStockPicker(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="p-4 border-b border-slate-100">
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    autoFocus
                    value={stockSearch}
                    onChange={e => setStockSearch(e.target.value)}
                    placeholder="Buscar por nombre, medida o código..."
                    className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
                  />
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {inventoryItems
                  .filter(it => {
                    const q = stockSearch.trim().toLowerCase();
                    if (!q) return true;
                    return `${it.name} ${it.measure || ''} ${it.item_code || ''}`
                      .toLowerCase()
                      .includes(q);
                  })
                  .slice(0, 40)
                  .map(it => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => handleAddFromStock(it)}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 truncate">{it.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {it.measure ? `${it.measure} · ` : ''}
                          Stock actual: {it.current_stock} {it.unit}
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-ecar-blue tabular-nums shrink-0">
                        {formatARS(Number(it.unit_cost) || 0)}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== VIEW: RESULT (PASO 05) ====================
  if (view === 'result' && activeNote) {
    const items = activeNote.items || [];
    const approvedItems = items.filter(i => i.decision === 'aprobado');
    const changedItems = approvedItems.filter(i => i.has_changes);
    const rejectedItems = items.filter(i => i.decision === 'rechazado');
    const linkedPOs = activeNote.purchase_orders || [];
    const emittedPOs = linkedPOs.filter(po => po.status !== 'borrador' && po.supplier_name !== 'A Definir');
    const draftPOs = linkedPOs.filter(po => po.status === 'borrador' || po.supplier_name === 'A Definir');
    const emittedTotal = emittedPOs.reduce((s, po) => s + (Number(po.total_amount) || 0), 0);
    const poById = new Map(linkedPOs.map(po => [po.id, po]));
    const statusInfo = STATUS_META[activeNote.status] || STATUS_META.borrador;
    const pendingList = getPendingItemsForNote(activeNote);

    return (
      <div className="space-y-5">
        {noticeBanner}
        <PurchaseOrderDetailModal po={activePOModal} onClose={() => setActivePOModal(null)} />

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setView('list')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
          >
            <ArrowLeft size={14} /> Volver al listado
          </button>
          <div className="text-xs text-slate-500">
            ECAR &rsaquo; Ger. Logística &rsaquo; <span className="font-semibold text-slate-800">Resultado de la nota</span>
          </div>
        </div>

        <OrderNoteWorkflowStepper
          currentStep={
            activeNote.status === 'por_revisar'
              ? 2
              : activeNote.status === 'en_revision'
                ? 3
                : emittedPOs.length === 0 && draftPOs.length > 0
                  ? 4
                  : 5
          }
        />

        {/* Dark Header Banner */}
        <div className="rounded-xl bg-slate-900 text-white p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-ecar-blue/25 text-sky-200 border border-sky-400/30">
              Gerencia de Logística · Seguimiento
            </span>
            <h1 className="text-2xl font-bold tracking-tight">Resultado de la nota</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Logística recibe la nota aprobada junto con las órdenes de compra emitidas: qué se aprobó, qué cambió, qué se rechazó y a qué OC fue cada ítem.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-slate-200">
              {activeNote.code}
            </span>
            <span className="px-3 py-1.5 rounded-full bg-white text-slate-900 text-xs font-bold">
              {statusInfo.label}
            </span>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Aprobados</div>
            <div className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
              {approvedItems.length} / {items.length}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">
              {changedItems.length} con cambios de Compras
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Rechazados</div>
            <div className="mt-1 text-2xl font-extrabold text-rose-700 tabular-nums">
              {rejectedItems.length}
            </div>
            <div className="text-xs text-slate-500 mt-0.5">con motivo registrado</div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Órdenes de Compra</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
              {emittedPOs.length}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {emittedPOs.length > 0
                ? `emitidas por ${formatARS(emittedTotal)}`
                : draftPOs.length > 0
                  ? 'en borrador — esperando emisión de Compras'
                  : 'emitidas por $ 0'}
            </div>
          </div>
        </div>

        {/* Emitted OCs Inline Section (visible to Logistics without requiring purchase_orders module access) */}
        {emittedPOs.length > 0 && (
          <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
                Órdenes de Compra emitidas por Compras ({emittedPOs.length})
              </div>
              {hasModule('purchase_orders') && onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('purchase_orders')}
                  className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
                >
                  Ir a Órdenes de Compra <ArrowRight size={13} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {emittedPOs.map(po => (
                <div
                  key={po.id}
                  className="bg-white rounded-lg border border-emerald-200/80 px-4 py-3 flex items-center justify-between gap-3 shadow-2xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileSignature size={13} className="text-ecar-blue shrink-0" />
                      <span className="font-mono text-xs font-bold text-ecar-blue">{po.po_number}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        Emitida
                      </span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 truncate mt-0.5">
                      {po.supplier_name}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                      {(po.items || []).length} ítem{(po.items || []).length !== 1 ? 's' : ''} ·{' '}
                      <strong className="text-slate-700">{formatARS(po.total_amount)}</strong> · Entrega:{' '}
                      {formatDateAR(po.delivery_date)}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setActivePOModal(po)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors"
                    >
                      <Eye size={13} /> Ver OC
                    </button>
                    <button
                      type="button"
                      onClick={() => exportPurchaseOrderPdf(po)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 transition-colors"
                    >
                      <FileDown size={13} /> PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Notice if draft OC exists (e.g. awaiting supplier assignment in Compras Paso 04) */}
        {emittedPOs.length === 0 && draftPOs.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900">
            <Clock size={16} className="text-amber-600 shrink-0" />
            <span>
              Los <strong>{approvedItems.length} ítem{approvedItems.length !== 1 ? 's' : ''} aprobado{approvedItems.length !== 1 ? 's' : ''}</strong> están pendientes de emisión formal de Orden de Compra por parte de Gerencia de Compras (asignación de proveedor y fecha de entrega). Apenas Compras la emita, aparecerá aquí lista para ver y descargar en PDF.
            </span>
          </div>
        )}

        {/* Dedicated Pending Items Card (linked to original note & Obra until resolved) */}
        {pendingList.length > 0 && (
          <div className="bg-amber-50/80 border border-amber-300/90 rounded-xl overflow-hidden shadow-2xs">
            <div className="px-5 py-3.5 bg-amber-100/70 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock size={16} className="text-amber-700 shrink-0" />
                <div>
                  <h2 className="text-sm font-bold text-amber-950">
                    {pendingList.length === 1
                      ? 'A esta nota le quedó 1 ítem pendiente de resolución'
                      : `A esta nota le quedaron ${pendingList.length} ítems pendientes de resolución`}
                  </h2>
                  <p className="text-[11px] text-amber-800">
                    Vinculados a <strong className="font-mono">{activeNote.code}</strong> · Obra / Sector:{' '}
                    <strong>{activeNote.sector_label}</strong> (siguen activos hasta que Compras los resuelva).
                  </p>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto bg-white">
              <table className="w-full text-left border-collapse min-w-[680px]">
                <thead>
                  <tr className="bg-amber-50/50 border-b border-amber-200/70 text-[10px] font-bold uppercase tracking-wider text-amber-900">
                    <th className="py-2 pl-5 pr-3">Ítem pendiente</th>
                    <th className="py-2 px-3 text-right">Solicitado</th>
                    <th className="py-2 px-3 text-right">Comprado</th>
                    <th className="py-2 px-3 text-right">Cant. Pendiente</th>
                    <th className="py-2 px-3">Situación</th>
                    <th className="py-2 pl-3 pr-5">Comentario de Compras</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-amber-100 text-xs">
                  {pendingList.map(p => (
                    <tr key={p.item.id} className="hover:bg-amber-50/30">
                      <td className="py-2.5 pl-5 pr-3 font-bold text-slate-900">
                        {p.item.description}{' '}
                        {p.item.measure && <span className="font-normal text-slate-500">{p.item.measure}</span>}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-600 whitespace-nowrap">
                        {p.requestedQty} {p.item.unit}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-emerald-700 font-semibold whitespace-nowrap">
                        {p.boughtQty} {p.item.unit}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums font-extrabold text-amber-800 whitespace-nowrap">
                        {p.pendingQty} {p.item.unit}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-bold">
                          {p.statusLabel}
                        </span>
                      </td>
                      <td className="py-2.5 pl-3 pr-5 text-slate-700">
                        {p.item.purchase_notes ? (
                          <span className="font-medium">{p.item.purchase_notes}</span>
                        ) : (
                          <span className="text-slate-400 italic">Sin comentario de Compras</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Comparison Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Resultado por ítem</h2>
              <p className="text-xs text-slate-500">
                {activeNote.sector_label} · Solicitante: {activeNote.requester_name} · Destino: {activeNote.destination}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {activeNote.reviewed_by && (
                <span className="text-xs text-slate-500 mr-2">
                  Revisado por <strong className="text-slate-700">{activeNote.reviewed_by}</strong>
                </span>
              )}
              <button
                type="button"
                onClick={() => void exportWeeklyOrderNoteExcel(activeNote)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 shadow-2xs transition-colors"
                title="Descargar Nota de Pedido en Excel corporativo ECAR"
              >
                <FileSpreadsheet size={13} /> Excel
              </button>
              <button
                type="button"
                onClick={() => void exportWeeklyOrderNotePdf(activeNote)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold hover:bg-slate-900 shadow-2xs transition-colors"
                title="Descargar o imprimir Nota de Pedido en PDF"
              >
                <FileDown size={13} /> PDF
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[880px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pl-4 pr-2 w-10">N°</th>
                  <th className="py-2.5 px-3">Ítem</th>
                  <th className="py-2.5 px-3">Solicitado</th>
                  <th className="py-2.5 px-3">Aprobado</th>
                  <th className="py-2.5 px-3">Estado</th>
                  <th className="py-2.5 px-3">OC / Proveedor</th>
                  <th className="py-2.5 px-3">Comentario de Compras</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {items.map((it, idx) => {
                  const reqSub = (Number(it.requested_qty) || 0) * (Number(it.requested_unit_price) || 0);
                  const appQty = Number(it.approved_qty ?? it.requested_qty) || 0;
                  const appPrice = Number(it.approved_unit_price ?? it.requested_unit_price) || 0;
                  const appSub = appQty * appPrice;
                  const matchedPO = it.purchase_order_id ? poById.get(it.purchase_order_id) || null : null;

                  return (
                    <tr
                      key={it.id}
                      className={
                        it.decision === 'rechazado'
                          ? 'bg-rose-50/40'
                          : it.has_changes
                            ? 'bg-amber-50/30'
                            : 'hover:bg-slate-50/60'
                      }
                    >
                      <td className="py-3 pl-4 pr-2 font-mono text-slate-400 font-semibold">
                        {it.line_number || idx + 1}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">
                          {it.description}{' '}
                          {it.measure && <span className="font-normal text-slate-500">{it.measure}</span>}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                            {ITEM_TYPE_LABELS[it.item_type] || it.item_type}
                          </span>
                          {(it.quotes?.length || 0) > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-ecar-blue text-[10px] font-semibold inline-flex items-center gap-0.5">
                              <Paperclip size={10} /> {it.quotes!.length} presup.
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums text-slate-700 whitespace-nowrap">
                        {it.requested_qty} {it.unit} · <span className="font-semibold">{formatARS(reqSub)}</span>
                      </td>
                      <td className="py-3 px-3 tabular-nums whitespace-nowrap">
                        {it.decision === 'rechazado' ? (
                          <span className="text-rose-600 font-semibold">—</span>
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <span
                              className={
                                it.has_changes ? 'font-bold text-amber-800' : 'text-slate-800 font-semibold'
                              }
                            >
                              {appQty} {it.unit} · {formatARS(appSub)}
                            </span>
                            {it.has_changes && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                Ajustado
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {it.decision === 'aprobado' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 size={11} />
                            {it.has_changes ? 'Aprobado c/ cambios' : 'Aprobado'}
                          </span>
                        )}
                        {it.decision === 'rechazado' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            <XCircle size={11} /> Rechazado
                          </span>
                        )}
                        {it.decision === 'pendiente' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            <Clock size={11} /> Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        {it.purchase_order_number ? (
                          <div>
                            {matchedPO ? (
                              <button
                                type="button"
                                onClick={() => setActivePOModal(matchedPO)}
                                className="font-mono text-[11px] font-bold text-ecar-blue hover:underline"
                              >
                                {it.purchase_order_number}
                              </button>
                            ) : (
                              <span className="font-mono text-[11px] font-bold text-ecar-blue">
                                {it.purchase_order_number}
                              </span>
                            )}
                            {it.assigned_supplier_name && (
                              <div className="text-[11px] text-slate-600 font-medium">
                                {it.assigned_supplier_name}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {it.purchase_notes ? (
                          <span className={it.decision === 'rechazado' ? 'text-rose-700 font-medium' : ''}>
                            {it.purchase_notes}
                          </span>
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
      </div>
    );
  }

  // ==================== VIEW: LIST ====================
  return (
    <div className="space-y-5">
      {noticeBanner}
      {/* Clinical Header */}
      <div className="clinical-module-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-ecar-blue/10 text-ecar-blue flex items-center justify-center shrink-0">
            <ClipboardList size={20} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">Notas de Pedido Semanales</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Carga semanal de materiales, insumos, herramientas y servicios con presupuestos adjuntos hacia Gerencia de Compras.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartNewNote}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 shadow-xs transition-colors shrink-0"
        >
          <Plus size={15} /> Nueva Nota Semanal
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Borradores</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">{kpis.borradores}</div>
          <div className="text-xs text-slate-500 mt-0.5">en preparación por Logística</div>
        </div>
        <button
          type="button"
          onClick={() => {
            setStatusFilter('con_pendientes');
            setPage(1);
          }}
          className={`text-left bg-white rounded-xl border p-4 shadow-2xs transition-colors ${
            statusFilter === 'con_pendientes'
              ? 'border-amber-500 ring-2 ring-amber-100'
              : 'border-amber-200/80 hover:border-amber-300'
          }`}
        >
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Con ítems pendientes</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">{kpis.conPendientes}</div>
          <div className="text-xs text-slate-500 mt-0.5">notas con saldo o ítems sin resolver</div>
        </button>
        <div className="bg-white rounded-xl border border-blue-200/80 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ecar-blue">En Compras</div>
          <div className="mt-1 text-2xl font-extrabold text-ecar-blue tabular-nums">{kpis.enCompras}</div>
          <div className="text-xs text-slate-500 mt-0.5">por revisar o en evaluación</div>
        </div>
        <div className="bg-white rounded-xl border border-emerald-200/80 p-4 shadow-2xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Resueltas</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">{kpis.cerradas}</div>
          <div className="text-xs text-slate-500 mt-0.5">100% resueltas sin pendientes</div>
        </div>
      </div>

      {/* Filters + Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: `Todas · ${notes.length}` },
                { id: 'con_pendientes', label: `Con pendientes · ${kpis.conPendientes}` },
                { id: 'borrador', label: `Borradores · ${kpis.borradores}` },
                { id: 'en_compras', label: `En Compras · ${kpis.enCompras}` },
                { id: 'cerradas', label: `Resueltas · ${kpis.cerradas}` },
              ] as const
            ).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Buscar por código, sector, ítem..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pl-4 pr-3">Nota</th>
                <th className="py-2.5 px-3">Obra / Sector</th>
                <th className="py-2.5 px-3">Semana</th>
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
                    Cargando notas de pedido...
                  </td>
                </tr>
              ) : paginatedNotes.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center">
                    <Package size={28} className="mx-auto text-slate-300 mb-2" />
                    <div className="text-sm font-semibold text-slate-600">
                      No hay notas de pedido en esta vista
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      Creá una nueva Nota Semanal para consolidar materiales, insumos y presupuestos hacia Compras.
                    </p>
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
                  const st = STATUS_META[n.status] || STATUS_META.borrador;
                  const pendingItems = getPendingItemsForNote(n);

                  return (
                    <tr key={n.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 pl-4 pr-3">
                        <div className="font-mono font-bold text-slate-900">{n.code}</div>
                        <div className="text-[10px] text-slate-400">{formatDateAR(n.order_date)}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-800">{n.sector_label}</div>
                        <div className="text-[11px] text-slate-500">{n.destination}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-600 tabular-nums whitespace-nowrap">
                        {n.week_from ? `${formatDateAR(n.week_from)} – ${formatDateAR(n.week_to)}` : '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-700">{n.requester_name || '—'}</td>
                      <td className="py-3 px-3 text-center font-bold text-slate-800 tabular-nums">
                        {items.length}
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
                          {pendingItems.length > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                              <Clock size={10} />
                              {pendingItems.length === 1
                                ? 'Quedó 1 ítem pendiente'
                                : `Quedaron ${pendingItems.length} ítems pendientes`}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                        {n.status === 'borrador' ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEditDraft(n)}
                              className="px-2.5 py-1.5 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 transition-colors"
                            >
                              Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteNote(n)}
                              title="Eliminar borrador"
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenResult(n)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition-colors"
                          >
                            <Eye size={13} /> Ver resultado
                          </button>
                        )}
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
          itemLabel="notas"
        />
      </div>
    </div>
  );
};
