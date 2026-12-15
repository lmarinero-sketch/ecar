import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useAppStore } from '../store/useStore';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard, Target, Landmark, Calculator, Users,
  Warehouse, Truck, FileSignature, Smartphone, ShoppingCart,
  Bell, FolderOpen, LogOut, Shield, Menu, X, DollarSign, Package,
  Calendar, ShoppingBag, ShieldAlert, ClipboardCheck, MessageSquareText, Wallet,
  PanelLeftClose, PanelLeftOpen, Search, ChevronRight, HardHat, Fuel,  Rocket,
  GraduationCap, KeyRound, Save, CheckCircle2, AlertCircle, Banknote,
  Activity, BookOpen, FileText, PieChart, Mail, Building2, Globe, ShieldCheck,
  Moon, Sun, Wrench, ArrowLeft, ClipboardList, Inbox, WifiOff
} from 'lucide-react';
import { usePurchaseRequests, useFuelLoads, useWeeklyOrderNotes } from '../hooks/useData';
import type { ModuleId } from '../lib/types';
import { MODULE_LABELS } from '../lib/types';
import { TutorialPanel } from './TutorialPanel';
import { GlobalModal } from './GlobalModal';
import { UserProfileModal } from './UserProfileModal';
import { GlobalOnboarding } from './onboarding/GlobalOnboarding';
import { useOnboardingStore } from '../store/useOnboardingStore';
import { HelpCircle } from 'lucide-react';
import { CommandPaletteModal } from './common/CommandPaletteModal';

/* ─── Icon map ─── */
const iconMap: Record<ModuleId, React.ElementType> = {
  bi: LayoutDashboard, liquidity: DollarSign, monthly_report: Calendar,
  wbs: Target, invoicing: Calculator, purchases: ShoppingCart,
  purchase_requests: ShoppingBag, purchase_orders: FileSignature,
  finances: Landmark, obligations: Bell,
  rrhh: Users, inventory: Package, logistics: Warehouse,
  fleet: Truck, certifications: FileSignature, field: Smartphone,
  safety: ShieldAlert, inspections: ClipboardCheck, rfi: MessageSquareText,
  expenses: Wallet, documents: FolderOpen, project_budget: HardHat,
  opportunities: Target, fuel: Fuel, budget_landing: HardHat,
  compras_intro: ShoppingCart, logistics_intro: Warehouse, obra_intro: Building2,
  finanzas_intro: Landmark, rrhh_intro: Users,
  payments: Banknote,
  payment_orders: Banknote,
  worker_payments: HardHat,
  nonconformities: ShieldAlert,
  supplier_eval: ClipboardCheck,
  guide: BookOpen, manual: FileText,
  implementation: Rocket, user_management: Users, user_activity: Activity,
  communications: Mail,
  weekly_report: PieChart,
  quality: ClipboardCheck,
  scope_changes: AlertCircle,
  // 6 Grupos Gerencia de Obras
  obra_panel: Building2,
  obra_gestion: Target,
  obra_recursos: Package,
  obra_calidad: ShieldCheck,
  obra_economia: DollarSign,
  obra_documentacion: FolderOpen,
  tools: Wrench,
  weekly_order_notes: ClipboardList,
  purchases_inbox: Inbox,
};

/* ─── Short labels for collapsed tooltips ─── */
const SHORT_LABELS: Record<ModuleId, string> = {
  bi: 'Dashboard', liquidity: 'Liquidez', monthly_report: 'Mensual',
  wbs: 'Planificación', invoicing: 'ARCA', purchases: 'Compras',
  purchase_requests: 'Pedidos de Obra', purchase_orders: 'OC / OT',
  finances: 'Finanzas', obligations: 'Alertas',
  rrhh: 'RRHH', inventory: 'Inventario', logistics: 'Despachos & Entregas',
  fleet: 'Flota', certifications: 'Certificaciones', field: 'Parte Diario',
  safety: 'Seguridad', inspections: 'Calidad', rfi: 'Consultas',
  expenses: 'Gastos', documents: 'Documentos', project_budget: 'Presupuestos',
  opportunities: 'Pipeline', fuel: 'Combustible', budget_landing: 'Introducción GPP',
  compras_intro: 'Introducción Compras', logistics_intro: 'Inicio Logística',
  obra_intro: 'Introducción Obra', finanzas_intro: 'Introducción Finanzas', rrhh_intro: 'Introducción RRHH',
  payments: 'Pagos',
  payment_orders: 'Órdenes Pago',
  worker_payments: 'Pagos Trabajadores',
  nonconformities: 'No Conf.',
  supplier_eval: 'Eval. Prov.',
  guide: 'Guía', manual: 'Manual ISO',
  implementation: 'Implementación', user_management: 'Usuarios', user_activity: 'Actividad',
  communications: 'Comunicaciones',
  weekly_report: 'Reporte GG',
  quality: 'Calidad',
  scope_changes: 'Adicionales',
  // 6 Grupos Gerencia de Obras
  obra_panel: 'Panel Obras',
  obra_gestion: 'Gestión Obra',
  obra_recursos: 'Recursos & Abast.',
  obra_calidad: 'Calidad & HyS',
  obra_economia: 'Gestión Económica',
  obra_documentacion: 'Documentación',
  tools: 'Herramientas',
  weekly_order_notes: 'Notas de Pedido',
  purchases_inbox: 'Pedidos',
};

/* ─── Module accent colors for active indicator ─── */
const MODULE_ACCENT: Partial<Record<ModuleId, string>> = {
  bi: 'bg-ecar-blue',
  liquidity: 'bg-emerald-500',
  purchases: 'bg-ecar-blue', purchase_orders: 'bg-ecar-blue',
  finances: 'bg-emerald-500', obligations: 'bg-amber-500',
  invoicing: 'bg-blue-500', monthly_report: 'bg-ecar-blue', expenses: 'bg-orange-500',
  rrhh: 'bg-ecar-blue',
  wbs: 'bg-ecar-blue', inventory: 'bg-ecar-blue', purchase_requests: 'bg-ecar-blue',
  logistics: 'bg-slate-500', fleet: 'bg-sky-500', certifications: 'bg-lime-600',
  field: 'bg-yellow-500', safety: 'bg-red-500', inspections: 'bg-pink-500',
  rfi: 'bg-rose-500', documents: 'bg-slate-400', project_budget: 'bg-ecar-blue',
  opportunities: 'bg-blue-600', fuel: 'bg-sky-600', budget_landing: 'bg-slate-700',
  compras_intro: 'bg-ecar-blue', logistics_intro: 'bg-slate-600', obra_intro: 'bg-amber-600',
  finanzas_intro: 'bg-emerald-600', rrhh_intro: 'bg-indigo-600',
  payments: 'text-emerald-500 bg-emerald-50',
  payment_orders: 'bg-purple-600',
  worker_payments: 'text-amber-600 bg-amber-50',
  nonconformities: 'bg-red-600',
  supplier_eval: 'bg-ecar-blue',
  guide: 'text-emerald-500 bg-emerald-50', manual: 'text-ecar-blue bg-slate-50',
  implementation: 'text-amber-500 bg-amber-50', user_management: 'text-slate-500 bg-slate-50', user_activity: 'text-blue-500 bg-blue-50',
  communications: 'text-sky-500 bg-sky-50',
  weekly_report: 'text-ecar-blue bg-slate-50',
  quality: 'bg-ecar-blue',
  obra_panel: 'bg-amber-600',
  obra_gestion: 'bg-amber-500',
  obra_recursos: 'bg-sky-600',
  obra_calidad: 'bg-rose-600',
  obra_economia: 'bg-emerald-600',
  obra_documentacion: 'bg-indigo-600',
  weekly_order_notes: 'bg-ecar-blue',
  purchases_inbox: 'bg-ecar-blue',
};

/* ─── Sidebar sections ─── */
export type SidebarSection = { label: string; emoji: string; items: { id: ModuleId; requires?: boolean }[] };

export const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    label: '', emoji: '',
    items: [
      { id: 'bi', requires: true },
      { id: 'liquidity', requires: true },
      { id: 'guide' },
      { id: 'manual' },
      { id: 'implementation' },
      { id: 'weekly_report' },
    ],
  },
  {
    label: 'Ger. Presupuestos', emoji: '📐',
    items: [
      { id: 'budget_landing', requires: true },
      { id: 'opportunities', requires: true },
      { id: 'project_budget', requires: true },
    ],
  },
  {
    label: 'Ger. Compras', emoji: '🛒',
    items: [
      { id: 'compras_intro', requires: true },
      { id: 'purchases_inbox' },
      { id: 'purchases', requires: true },
      { id: 'purchase_orders', requires: true },
      { id: 'payment_orders', requires: true },
      { id: 'supplier_eval', requires: true },
    ],
  },
  {
    label: 'Ger. Logística', emoji: '',
    items: [
      { id: 'logistics_intro', requires: true },
      { id: 'weekly_order_notes' },
      { id: 'purchase_requests' },
      { id: 'logistics', requires: true },
      { id: 'fleet', requires: true },
      { id: 'fuel', requires: true },
      { id: 'inventory', requires: true },
      { id: 'tools', requires: true },
    ],
  },
  {
    label: 'Ger. Obras', emoji: '🏗️',
    items: [
      { id: 'obra_panel', requires: true },
      { id: 'obra_gestion', requires: true },
      { id: 'obra_recursos', requires: true },
      { id: 'obra_calidad', requires: true },
      { id: 'obra_economia', requires: true },
      { id: 'obra_documentacion', requires: true },
    ],
  },
  {
    label: 'Ger. Adm. y Finanzas', emoji: '💼',
    items: [
      { id: 'finanzas_intro', requires: true },
      { id: 'finances', requires: true },
      { id: 'obligations', requires: true },
      { id: 'certifications', requires: true },
      { id: 'expenses', requires: true },
      { id: 'payments', requires: true },
      { id: 'worker_payments', requires: true },
    ],
  },
  {
    label: 'Ger. RRHH', emoji: '👥',
    items: [
      { id: 'rrhh_intro', requires: true },
      { id: 'rrhh', requires: true },
    ],
  },
  {
    label: 'Comunicaciones', emoji: '💬',
    items: [
      { id: 'communications', requires: true },
    ],
  },
  {
    label: 'Sistema', emoji: '⚙️',
    items: [
      { id: 'user_management' as ModuleId, requires: false },
      { id: 'user_activity' as ModuleId, requires: false },
    ],
  },
];

/* ─── Mapa jerárquico determinístico de navegación Padre (← Volver y Breadcrumb) ─── */
const MODULE_PARENT_MAP: Partial<Record<ModuleId, { parentId: ModuleId; sectionLabel: string }>> = {
  opportunities: { parentId: 'budget_landing', sectionLabel: 'Ger. Presupuestos' },
  project_budget: { parentId: 'budget_landing', sectionLabel: 'Ger. Presupuestos' },
  wbs: { parentId: 'budget_landing', sectionLabel: 'Ger. Presupuestos' },
  purchases_inbox: { parentId: 'compras_intro', sectionLabel: 'Ger. Compras' },
  purchases: { parentId: 'compras_intro', sectionLabel: 'Ger. Compras' },
  purchase_orders: { parentId: 'compras_intro', sectionLabel: 'Ger. Compras' },
  payment_orders: { parentId: 'compras_intro', sectionLabel: 'Ger. Compras' },
  supplier_eval: { parentId: 'compras_intro', sectionLabel: 'Ger. Compras' },
  weekly_order_notes: { parentId: 'logistics_intro', sectionLabel: 'Ger. Logística' },
  purchase_requests: { parentId: 'logistics_intro', sectionLabel: 'Ger. Logística' },
  logistics: { parentId: 'logistics_intro', sectionLabel: 'Ger. Logística' },
  fleet: { parentId: 'logistics_intro', sectionLabel: 'Ger. Logística' },
  fuel: { parentId: 'fleet', sectionLabel: 'Flota y Maquinaria' },
  inventory: { parentId: 'logistics_intro', sectionLabel: 'Ger. Logística' },
  tools: { parentId: 'logistics_intro', sectionLabel: 'Ger. Logística' },
  obra_gestion: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  obra_recursos: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  obra_calidad: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  obra_economia: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  obra_documentacion: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  field: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  safety: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  inspections: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  quality: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  nonconformities: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  rfi: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  documents: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  scope_changes: { parentId: 'obra_panel', sectionLabel: 'Ger. Obras' },
  finances: { parentId: 'finanzas_intro', sectionLabel: 'Ger. Adm. y Finanzas' },
  obligations: { parentId: 'finanzas_intro', sectionLabel: 'Ger. Adm. y Finanzas' },
  certifications: { parentId: 'finanzas_intro', sectionLabel: 'Ger. Adm. y Finanzas' },
  expenses: { parentId: 'finanzas_intro', sectionLabel: 'Ger. Adm. y Finanzas' },
  payments: { parentId: 'finanzas_intro', sectionLabel: 'Ger. Adm. y Finanzas' },
  worker_payments: { parentId: 'finanzas_intro', sectionLabel: 'Ger. Adm. y Finanzas' },
  invoicing: { parentId: 'finanzas_intro', sectionLabel: 'Ger. Adm. y Finanzas' },
  rrhh: { parentId: 'rrhh_intro', sectionLabel: 'Ger. RRHH' },
};

/* ════════════════════════════════════════════════════════════ */
/*                          LAYOUT                             */
/* ════════════════════════════════════════════════════════════ */
export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeModule, setActiveModule, sidebarOpen, setSidebarOpen, tutorialMode, setTutorialMode, seenFuelRequests, darkMode, toggleDarkMode } = useAppStore();
  const { profile, signOut, changePassword, hasModule, isAdmin, isModuleHidden } = useAuth();
  const [expanded, setExpanded] = useState(true);
  const [contentKey, setContentKey] = useState(0);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const prevModule = useRef(activeModule);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>({});
  const [subView, setSubView] = useState<{ label: string; onBack: () => void } | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    const onGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onGlobalKeyDown);
    return () => window.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  const { startTour } = useOnboardingStore();
  const { data: purchaseRequests = [] } = usePurchaseRequests();
  const pendingRequests = purchaseRequests.filter(r => r.status === 'pending').length;

  const { data: weeklyOrderNotes = [] } = useWeeklyOrderNotes();
  const pendingInboxNotes = weeklyOrderNotes.filter(n => n.status === 'por_revisar').length;
  const recentEmittedNotes = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000;
    return weeklyOrderNotes.filter(n => {
      const hasEmitted = (n.purchase_orders || []).some(po => po.status !== 'borrador' && po.supplier_name !== 'A Definir');
      const ts = n.closed_at ? new Date(n.closed_at).getTime() : 0;
      return hasEmitted && ts >= weekAgo;
    }).length;
  }, [weeklyOrderNotes]);

  const { data: fuelLoads = [] } = useFuelLoads();
  const unseenFuelReqs = fuelLoads.filter(l => l.workflow_status === 'requested' && !seenFuelRequests.includes(l.id)).length;

  const roleAlerts = useMemo(() => {
    const list: Array<{ id: string; label: string; count: number; target: ModuleId; color: string }> = [];
    if (pendingInboxNotes > 0 && !isModuleHidden('purchases_inbox')) {
      list.push({ id: 'inbox', label: 'Pedidos por revisar (Compras)', count: pendingInboxNotes, target: 'purchases_inbox', color: 'text-amber-600 bg-amber-50' });
    }
    if (recentEmittedNotes > 0 && !isModuleHidden('weekly_order_notes')) {
      list.push({ id: 'notes', label: 'Notas con OC emitida (últimos 7d)', count: recentEmittedNotes, target: 'weekly_order_notes', color: 'text-emerald-700 bg-emerald-50' });
    }
    if (pendingRequests > 0 && !isModuleHidden('purchase_requests')) {
      list.push({ id: 'reqs', label: 'Pedidos de Obra pendientes', count: pendingRequests, target: 'purchase_requests', color: 'text-ecar-blue bg-blue-50' });
    }
    if (unseenFuelReqs > 0 && !isModuleHidden('fuel') && hasModule('fuel')) {
      list.push({ id: 'fuel', label: 'Solicitudes de Combustible', count: unseenFuelReqs, target: 'fuel', color: 'text-rose-600 bg-rose-50' });
    }
    return list;
  }, [pendingInboxNotes, recentEmittedNotes, pendingRequests, unseenFuelReqs, isModuleHidden, hasModule]);

  const totalAlertsCount = roleAlerts.reduce((s, a) => s + a.count, 0);

  // Listen to module sub-view navigation events for 3rd-level breadcrumb & deterministic back button
  useEffect(() => {
    const handler = (e: Event) => {
      const custom = e as CustomEvent<{ label: string | null; onBack?: () => void }>;
      if (custom.detail && custom.detail.label && custom.detail.onBack) {
        setSubView({ label: custom.detail.label, onBack: custom.detail.onBack });
      } else {
        setSubView(null);
      }
    };
    window.addEventListener('ecar-subview-change', handler);
    return () => window.removeEventListener('ecar-subview-change', handler);
  }, []);

  // Trigger content animation on module change
  useEffect(() => {
    if (prevModule.current !== activeModule) {
      setContentKey(k => k + 1);
      prevModule.current = activeModule;
      setSubView(null);
    }
    
    // Auto-expand the section containing the active module
    const activeSectionIndex = SIDEBAR_SECTIONS.findIndex(s => (s.items || []).some(i => i.id === activeModule));
    if (activeSectionIndex !== -1) {
      setExpandedSections(prev => ({ ...prev, [activeSectionIndex]: true }));
    }
  }, [activeModule]);

  const getRootModule = (): ModuleId => {
    if (!isModuleHidden('bi') && hasModule('bi')) return 'bi';
    for (const section of SIDEBAR_SECTIONS) {
      const first = section.items.find(i =>
        !isModuleHidden(i.id) &&
        ((i.id === 'user_management' || i.id === 'user_activity') ? isAdmin : (!i.requires || hasModule(i.id)))
      );
      if (first) return first.id;
    }
    return 'bi';
  };

  const handleBackNavigation = () => {
    if (subView) {
      subView.onBack();
      return;
    }
    const parentInfo = MODULE_PARENT_MAP[activeModule];
    if (parentInfo && !isModuleHidden(parentInfo.parentId) && hasModule(parentInfo.parentId)) {
      setActiveModule(parentInfo.parentId);
      return;
    }
    const rootMod = getRootModule();
    if (activeModule !== rootMod) {
      setActiveModule(rootMod);
    }
  };

  const handleSelect = (id: ModuleId) => {
    setActiveModule(id);
    setSidebarOpen(false);
  };

  // Si el módulo activo fue ocultado por un admin (p. ej. quedó guardado en caché
  // o se navegó desde un acceso directo), redirigir al primer módulo visible.
  const activeHidden = !!profile && isModuleHidden(activeModule);
  useEffect(() => {
    if (!activeHidden) return;
    for (const section of SIDEBAR_SECTIONS) {
      const first = section.items.find(i =>
        !isModuleHidden(i.id) &&
        ((i.id === 'user_management' || i.id === 'user_activity') ? isAdmin : (!i.requires || hasModule(i.id)))
      );
      if (first) { setActiveModule(first.id); return; }
    }
  }, [activeHidden]);

  const availableModulesForPalette = useMemo(() => {
    const list: Array<{ id: ModuleId; label: string; section: string }> = [];
    for (const sec of SIDEBAR_SECTIONS) {
      for (const item of sec.items || []) {
        if (isModuleHidden(item.id)) continue;
        const allowed =
          item.id === 'user_management' || item.id === 'user_activity'
            ? isAdmin
            : !item.requires || hasModule(item.id);
        if (allowed) {
          list.push({
            id: item.id,
            label: MODULE_LABELS[item.id] || SHORT_LABELS[item.id] || item.id,
            section: sec.label || 'General',
          });
        }
      }
    }
    return list;
  }, [isAdmin, hasModule, isModuleHidden]);

  return (
    <div className="flex h-screen bg-surface-secondary dark:bg-[#0b1329] flex-col md:flex-row overflow-hidden">

      {/* ─── Sidebar ─── */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-40
        ${expanded ? 'w-[240px]' : 'w-[68px]'}
        bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 flex flex-col shrink-0 overflow-hidden
        transition-all duration-300 ease-smooth
        transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        shadow-[1px_0_0_0_rgba(0,0,0,0.02)]
      `}>

        {/* ── Logo area ── */}
        <div className={`h-[56px] flex items-center ${expanded ? 'px-4 justify-between' : 'justify-center'} border-b border-slate-100 dark:border-slate-800 shrink-0`}>
          {expanded ? (
            <>
              <div className="flex items-center gap-2.5 group">
                <div className="w-9 h-9 rounded-full bg-white ring-1 ring-slate-200/80 shadow-[0_1px_4px_rgba(0,0,0,0.06)] group-hover:shadow-[0_2px_12px_rgba(17,92,156,0.15)] group-hover:ring-ecar-blue/30 transition-all duration-300 overflow-hidden flex items-center justify-center p-[3px]">
                  <img src="/logoECAR.png" alt="ECAR" className="w-full h-full object-contain rounded-full" />
                </div>
                <div className="flex flex-col">
                  <span className="text-slate-900 dark:text-white font-bold text-sm tracking-tight leading-none">ECAR</span>
                  <span className="text-slate-400 dark:text-slate-500 text-[9px] font-medium tracking-wider uppercase">ERP Sistema</span>
                </div>
              </div>
              <button
                id="btn-collapse-sidebar"
                onClick={() => setExpanded(false)}
                className="text-slate-400 hover:text-slate-600 p-2 rounded-lg hover:bg-slate-100 transition-all"
                title="Colapsar sidebar"
              >
                <PanelLeftClose size={16} />
              </button>
            </>
          ) : (
            <button
              onClick={() => setExpanded(true)}
              className="group"
              title="Expandir sidebar"
            >
              <div className="w-9 h-9 rounded-full bg-white ring-1 ring-slate-200/80 shadow-[0_1px_4px_rgba(0,0,0,0.06)] group-hover:shadow-[0_2px_12px_rgba(17,92,156,0.15)] group-hover:ring-ecar-blue/30 group-hover:scale-105 transition-all duration-300 overflow-hidden flex items-center justify-center p-[3px]">
                <img src="/logoECAR.png" alt="ECAR" className="w-full h-full object-contain rounded-full" />
              </div>
            </button>
          )}
        </div>

        {/* ── Navigation ── */}
        <div className="flex-1 overflow-y-auto py-2 sidebar-scrollbar">
          {SIDEBAR_SECTIONS.map((section, si) => {
            const visibleItems = (section.items || []).filter(
              item => {
                // Módulos ocultados por un admin (aplica también a admins)
                if (isModuleHidden(item.id)) return false;
                // user_management and user_activity are admin-only
                if (item.id === 'user_management' || item.id === 'user_activity') return isAdmin;
                return !item.requires || hasModule(item.id);
              }
            );
            if (!visibleItems.length) return null;

            return (
              <div key={si} className={si > 0 ? 'mt-1' : ''}>
                {/* Section divider/label (Estética Clínica Limpia sin bloques azules ni emojis) */}
                {section.label && expanded && (
                  <div className="mx-2 mt-3.5 mb-1">
                    <button 
                      type="button"
                      onClick={() => setExpandedSections(prev => ({ ...prev, [si]: !prev[si] }))}
                      className="w-full flex items-center justify-between px-2.5 py-1.5 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors rounded-md group cursor-pointer"
                    >
                      <span className="text-[10.5px] font-bold uppercase tracking-[0.12em]">
                        {section.label}
                      </span>
                      <ChevronRight size={12} className={`text-slate-400 group-hover:text-slate-600 transition-transform duration-200 ${expandedSections[si] ? 'rotate-90' : ''}`} />
                    </button>
                  </div>
                )}
                {section.label && !expanded && (
                  <div className="mx-3 my-2 border-t border-slate-200/80 dark:border-slate-800" />
                )}

                {(!section.label || expandedSections[si] || !expanded) && (
                  <div className={expanded ? 'px-2 space-y-0.5' : 'px-1.5 space-y-0.5'}>
                    {visibleItems.map((item, idx) => (
                      <SidebarItem
                        key={item.id}
                        id={item.id}
                        icon={iconMap[item.id]}
                        active={activeModule}
                        expanded={expanded}
                        onSelect={handleSelect}
                        delay={idx * 20}
                        badgeCount={item.id === 'purchase_requests' ? pendingRequests : item.id === 'purchases_inbox' ? pendingInboxNotes : item.id === 'fuel' ? unseenFuelReqs : 0}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* ── Footer ── */}
        <div className={`border-t border-slate-100 dark:border-slate-800 ${expanded ? 'p-3 pb-5' : 'p-2 pb-4'}`}>
          {/* Expand toggle (collapsed) */}
          {!expanded && (
            <button
              onClick={() => setExpanded(true)}
              className="w-full flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all mb-2"
              title="Expandir"
            >
              <PanelLeftOpen size={16} />
            </button>
          )}

          {/* User info */}
          <div 
            onClick={() => setShowProfileModal(true)}
            className={`flex items-center ${expanded ? 'gap-2.5 px-1.5' : 'justify-center'} mb-2 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/80 p-2 rounded-lg transition-colors`}
            title="Mi Perfil"
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-ecar-blue/10 to-ecar-blue/20 flex items-center justify-center text-ecar-blue dark:text-sky-300 text-[11px] font-bold shrink-0 ring-1 ring-ecar-blue/10 dark:ring-sky-500/20">
              {profile?.full_name?.charAt(0) || '?'}
            </div>
            {expanded && (
              <div className="flex-1 min-w-0">
                <p className="text-slate-800 dark:text-slate-100 text-xs font-semibold truncate">{profile?.full_name}</p>
                <p className="text-slate-400 dark:text-slate-500 text-[10px] flex items-center gap-1 font-medium">
                  {isAdmin && <Shield size={9} className="text-amber-500" />}
                  {isAdmin ? 'Admin' : 'Colaborador'}
                </p>
              </div>
            )}
          </div>

          {/* Dark Mode toggle (Sidebar) */}
          <button
            id="sidebar-toggle-dark"
            onClick={toggleDarkMode}
            className={`flex items-center ${expanded ? 'gap-2 px-2.5 w-full' : 'justify-center w-full'} py-2 rounded-lg text-slate-400 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-xs font-medium mb-0.5`}
            title={darkMode ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
          >
            {darkMode ? <Sun size={15} className="text-amber-400" /> : <Moon size={15} />}
            {expanded && <span>{darkMode ? 'Modo Claro' : 'Modo Oscuro'}</span>}
          </button>

          {/* Change Password */}
          <button
            onClick={() => { setShowPasswordModal(true); setNewPassword(''); setConfirmPassword(''); setPasswordMsg(null); }}
            className={`flex items-center ${expanded ? 'gap-2 px-2.5 w-full' : 'justify-center w-full'} py-2 rounded-lg text-slate-400 hover:text-ecar-blue dark:hover:text-sky-400 hover:bg-blue-50 dark:hover:bg-slate-800 transition-all text-xs font-medium mb-0.5`}
            title="Cambiar contraseña"
          >
            <KeyRound size={15} />
            {expanded && <span>Cambiar Contraseña</span>}
          </button>

          {/* Logout */}
          <button
            onClick={signOut}
            className={`flex items-center ${expanded ? 'gap-2 px-2.5 w-full' : 'justify-center w-full'} py-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all text-xs font-medium`}
            title="Cerrar sesión"
          >
            <LogOut size={15} />
            {expanded && <span>Cerrar Sesión</span>}
          </button>

          {expanded && (
            <p className="text-[8px] text-slate-300 text-center mt-2 font-semibold tracking-[0.15em] uppercase">
              Grow Labs
            </p>
          )}
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-30 md:hidden animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* ─── Main Content ─── */}
      <main className="flex-1 relative overflow-y-auto z-10 w-full flex flex-col">
        {/* Sticky Header */}
        <header className="sticky top-0 bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-slate-800 px-3 md:px-6 py-2.5 flex justify-between items-center gap-2 z-20">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            {/* Mobile menu trigger integrado en el flujo del header */}
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 active:scale-95 transition-transform shrink-0"
              aria-label="Abrir menú de navegación"
            >
              {sidebarOpen ? <X size={17} /> : <Menu size={17} />}
            </button>

            {/* Botón ← Volver determinístico hacia nivel padre */}
            {(subView !== null || activeModule !== getRootModule()) && (
              <button
                type="button"
                onClick={handleBackNavigation}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all shadow-xs cursor-pointer"
                title="Volver al nivel anterior"
              >
                <ArrowLeft size={13} />
                <span>Volver</span>
              </button>
            )}

            {/* Module breadcrumb clickeable de hasta 3 niveles */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm flex-wrap">
              <button
                type="button"
                onClick={() => {
                  if (subView) setSubView(null);
                  setActiveModule(getRootModule());
                }}
                className="text-slate-400 hover:text-ecar-blue dark:text-slate-400 dark:hover:text-sky-400 font-medium hidden sm:inline transition-colors cursor-pointer"
                title="Ir al Inicio (ECAR)"
              >
                ECAR
              </button>

              {MODULE_PARENT_MAP[activeModule] && (
                <>
                  <ChevronRight size={12} className="text-slate-300 dark:text-slate-600 hidden sm:block" />
                  <button
                    type="button"
                    onClick={() => {
                      const parent = MODULE_PARENT_MAP[activeModule]!;
                      setSubView(null);
                      setActiveModule(parent.parentId);
                    }}
                    className="text-slate-500 hover:text-ecar-blue dark:text-slate-400 dark:hover:text-sky-400 font-medium hidden md:inline transition-colors cursor-pointer"
                    title={`Volver a ${MODULE_PARENT_MAP[activeModule]!.sectionLabel}`}
                  >
                    {MODULE_PARENT_MAP[activeModule]!.sectionLabel}
                  </button>
                </>
              )}

              <ChevronRight size={12} className="text-slate-300 dark:text-slate-600 hidden sm:block" />

              {subView ? (
                <>
                  <button
                    type="button"
                    onClick={() => subView.onBack()}
                    className="text-slate-600 hover:text-ecar-blue dark:text-slate-300 dark:hover:text-sky-400 font-semibold transition-colors cursor-pointer"
                    title={`Volver a ${MODULE_LABELS[activeModule]}`}
                  >
                    {MODULE_LABELS[activeModule]}
                  </button>
                  <ChevronRight size={12} className="text-slate-300 dark:text-slate-600" />
                  <h2 className="font-semibold text-slate-900 dark:text-white tracking-tight">
                    {subView.label}
                  </h2>
                </>
              ) : (
                <h2 className="font-semibold text-slate-900 dark:text-white tracking-tight">
                  {MODULE_LABELS[activeModule]}
                </h2>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Offline indicator pill */}
            {!isOnline && (
              <span
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-[11px] font-bold"
                title="Sin conexión a internet — los borradores locales se conservan"
              >
                <WifiOff size={13} /> Sin conexión
              </span>
            )}

            {/* Role-aware Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowAlerts(prev => !prev)}
                className="relative p-2 rounded-lg border border-slate-200/80 dark:border-slate-700/60 bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 hover:text-ecar-blue transition-colors cursor-pointer"
                title="Centro de alertas pendientes"
              >
                <Bell size={15} />
                {totalAlertsCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-600 text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                    {totalAlertsCount > 99 ? '99+' : totalAlertsCount}
                  </span>
                )}
              </button>

              {showAlerts && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setShowAlerts(false)} />
                  <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-700 shadow-xl z-40 overflow-hidden">
                    <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Pendientes de tu área</span>
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums">{totalAlertsCount} total</span>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-72 overflow-y-auto">
                      {roleAlerts.length === 0 ? (
                        <div className="p-5 text-center text-xs text-slate-400">
                          <CheckCircle2 size={20} className="mx-auto mb-1.5 text-emerald-500" />
                          Sin alertas pendientes en tus módulos.
                        </div>
                      ) : (
                        roleAlerts.map(a => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              setShowAlerts(false);
                              handleSelect(a.target);
                            }}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                          >
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{a.label}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums shrink-0 ${a.color}`}>
                              {a.count}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Search bar / Command Palette ⌘K */}
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="flex items-center gap-2 px-2.5 md:px-3 py-1.5 bg-slate-50 dark:bg-slate-800/80 rounded-lg text-xs text-slate-400 border border-slate-200/80 dark:border-slate-700/60 hover:border-ecar-blue/40 dark:hover:border-sky-500/40 hover:bg-white dark:hover:bg-slate-800 transition-all cursor-pointer md:min-w-[190px] group"
              title="Búsqueda rápida de módulos, patentes y artículos (Ctrl+K)"
            >
              <Search size={13} className="text-slate-400 group-hover:text-ecar-blue transition-colors" />
              <span className="hidden md:inline group-hover:text-slate-600 dark:group-hover:text-slate-200 transition-colors">Buscar...</span>
              <kbd className="hidden md:inline ml-auto text-[10px] font-mono bg-white dark:bg-slate-700 px-1.5 py-0.5 rounded border border-slate-200/80 dark:border-slate-600 text-slate-400">Ctrl K</kbd>
            </button>

            {/* Dark mode toggle (Header) */}
            <button
              id="btn-header-dark-mode"
              onClick={toggleDarkMode}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold transition-all shadow-sm ${
                darkMode
                  ? 'bg-amber-400/15 text-amber-300 border-amber-400/30 hover:bg-amber-400/25'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
              title={darkMode ? 'Cambiar a Modo Claro' : 'Cambiar a Modo Oscuro'}
            >
              {darkMode ? <Sun size={13} className="text-amber-400" /> : <Moon size={13} className="text-slate-600" />}
              <span className="hidden sm:inline">{darkMode ? 'Modo Claro' : 'Modo Oscuro'}</span>
            </button>

            {/* Link a Web Pública / Showcase */}
            <a
              href="/paginaweb"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold transition-all bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100 hover:text-sky-900 shadow-sm"
              title="Ver Página Web Institucional y Showcase 3D"
            >
              <Globe size={13} className="text-sky-600" />
              <span className="hidden sm:inline">Página Web</span>
            </a>

            {/* Tour toggle */}
            <button
              onClick={() => startTour(activeModule)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold transition-all bg-slate-50 text-slate-500 border-slate-200/80 hover:bg-slate-100 hover:text-ecar-blue"
              title="Ver Guía del Módulo"
            >
              <HelpCircle size={13} />
              <span className="hidden sm:inline">Guía</span>
            </button>

            {/* Tutorial toggle */}
            <button
              onClick={() => setTutorialMode(!tutorialMode)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-semibold transition-all ${
                tutorialMode
                  ? 'bg-ecar-blue text-white border-ecar-blue shadow-md'
                  : 'bg-blue-50 text-blue-600 border-blue-100/80 hover:bg-blue-100'
              }`}
              title="Modo Tutorial"
            >
              <GraduationCap size={13} />
              <span className="hidden sm:inline">Tutorial</span>
            </button>

            {/* Connection status */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-100/80">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-soft" />
              <span className="text-[10px] text-emerald-600 font-semibold hidden sm:inline">Conectado</span>
            </div>
          </div>
        </header>

        {/* Content with entrance animation */}
        <div key={contentKey} className="p-4 md:p-6 pb-28 md:pb-32 w-full flex-1 flex flex-col animate-fade-in">
          {activeHidden ? null : children}
        </div>
      </main>

      {/* Tutorial Panel */}
      <TutorialPanel />

      {/* Global Onboarding Tour */}
      <GlobalOnboarding activeModule={activeModule} />

      {/* Password Change Modal */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4" onClick={() => setShowPasswordModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-sm w-full p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-lg bg-blue-100 flex items-center justify-center">
                  <KeyRound size={18} className="text-ecar-blue" />
                </div>
                <h3 className="font-bold text-gray-800">Cambiar Contraseña</h3>
              </div>
              <button onClick={() => setShowPasswordModal(false)} className="text-gray-400 hover:text-gray-600 p-1 rounded-lg hover:bg-gray-100 transition-all">
                <X size={18} />
              </button>
            </div>

            {passwordMsg && (
              <div className={`rounded-lg p-3 flex items-center gap-2 text-sm ${passwordMsg.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                {passwordMsg.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {passwordMsg.text}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 block">Nueva Contraseña</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                minLength={6}
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-ecar-blue/20 focus:border-ecar-blue transition-all"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-gray-600 block">Confirmar Contraseña</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Repetí la contraseña"
                className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-ecar-blue/20 focus:border-ecar-blue transition-all"
              />
            </div>

            <button
              disabled={passwordLoading || newPassword.length < 6 || newPassword !== confirmPassword}
              onClick={async () => {
                setPasswordLoading(true);
                setPasswordMsg(null);
                const result = await changePassword(newPassword);
                if (result.error) {
                  setPasswordMsg({ type: 'error', text: result.error });
                } else {
                  setPasswordMsg({ type: 'success', text: '¡Contraseña actualizada exitosamente!' });
                  setNewPassword('');
                  setConfirmPassword('');
                  setTimeout(() => setShowPasswordModal(false), 1500);
                }
                setPasswordLoading(false);
              }}
              className="btn-primary w-full py-2.5"
            >
              {passwordLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Save size={16} /> Guardar Contraseña
                </>
              )}
            </button>

            {newPassword.length > 0 && newPassword.length < 6 && (
              <p className="text-[10px] text-amber-600">La contraseña debe tener al menos 6 caracteres</p>
            )}
            {confirmPassword.length > 0 && newPassword !== confirmPassword && (
              <p className="text-[10px] text-red-500">Las contraseñas no coinciden</p>
            )}
          </div>
        </div>
      )}

      {/* User Profile Modal */}
      {showProfileModal && (
        <UserProfileModal onClose={() => setShowProfileModal(false)} />
      )}

      {/* Command Palette Global (Ctrl+K / ⌘K) */}
      <CommandPaletteModal
        isOpen={commandOpen}
        onClose={() => setCommandOpen(false)}
        onSelectModule={handleSelect}
        availableModules={availableModulesForPalette}
      />

      {/* Global Modals */}
      <GlobalModal />
    </div>
  );
};

/* ═══════════════════════════════════════════════ */
/*               SIDEBAR ITEM                      */
/* ═══════════════════════════════════════════════ */
const SidebarItem: React.FC<{
  id: ModuleId;
  icon: React.ElementType;
  active: ModuleId;
  expanded: boolean;
  onSelect: (id: ModuleId) => void;
  delay?: number;
  badgeCount?: number;
}> = ({ id, icon: Icon, active, expanded, onSelect, delay: _delay = 0, badgeCount = 0 }) => {
  const isActive = active === id;
  const accent = MODULE_ACCENT[id] || 'bg-ecar-blue';

  return (
    <button
      onClick={() => onSelect(id)}
      className={`
        group relative flex items-center w-full transition-all duration-200 ease-smooth
        ${expanded
          ? 'gap-2.5 px-3 py-[9px] rounded-lg text-left'
          : 'justify-center py-2.5 rounded-lg mx-auto'
        }
        ${isActive
          ? 'bg-ecar-blueLight dark:bg-ecar-blue/40 text-ecar-blue dark:text-sky-300 shadow-[0_1px_3px_rgba(17,92,156,0.06)]'
          : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/60'
        }
      `}
      title={expanded ? undefined : SHORT_LABELS[id]}
    >
      {/* Active accent bar */}
      {isActive && (
        <span className={`absolute ${expanded ? 'left-0 w-[3px] h-5 rounded-r-full' : 'left-1 w-[3px] h-4 rounded-full'} top-1/2 -translate-y-1/2 ${accent} transition-all duration-300`} />
      )}

      <Icon
        size={expanded ? 16 : 18}
        className={`shrink-0 transition-all duration-200 ${
          isActive
            ? 'text-ecar-blue dark:text-sky-300'
            : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-200'
        }`}
        strokeWidth={isActive ? 2.2 : 1.8}
      />

      {expanded ? (
        <span className={`text-[13px] font-medium truncate transition-colors duration-200 whitespace-nowrap ${
          isActive ? 'text-ecar-blue dark:text-sky-300 font-semibold' : ''
        }`}>
          {SHORT_LABELS[id]}
        </span>
      ) : (
        <>
          {/* Active dot for collapsed */}
          {isActive && (
            <span className={`absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full ${accent}`} />
          )}
          {/* Tooltip (collapsed) */}
          <span className="tooltip-bubble left-full ml-3">
            {SHORT_LABELS[id]}
          </span>
        </>
      )}

      {/* Badge Notification */}
      {badgeCount > 0 && (
        <span
          title={`${badgeCount} pedido(s) pendiente(s) de revisión`}
          className={`absolute ${expanded ? 'right-2' : 'top-1 right-1'} bg-amber-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full flex items-center justify-center min-w-[18px] h-[18px] shadow-sm`}
        >
          {badgeCount > 99 ? '99+' : badgeCount}
        </span>
      )}
    </button>
  );
};
