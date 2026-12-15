import { useEffect, lazy, Suspense } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './components/LoginPage';
import { useAppStore } from './store/useStore';
import { ActivityTracker } from './components/ActivityTracker';
import { useOfflineSync } from './hooks/useOfflineSync';

// Lazy-loaded public routes (only downloaded when accessed)
const CheckInPage = lazy(() => import('./components/CheckInPage').then(m => ({ default: m.CheckInPage })));
const ManualCheckInPage = lazy(() => import('./components/ManualCheckInPage').then(m => ({ default: m.ManualCheckInPage })));
const VehicleCheckInPage = lazy(() => import('./components/VehicleCheckInPage').then(m => ({ default: m.VehicleCheckInPage })));
const VehicleTrackingPage = lazy(() => import('./components/tracking/VehicleTrackingPage').then(m => ({ default: m.VehicleTrackingPage })));
const MesaTecnicaPresentation = lazy(() => import('./components/MesaTecnicaPresentation').then(m => ({ default: m.MesaTecnicaPresentation })));
const FuelRequestPage = lazy(() => import('./components/FuelRequestPage').then(m => ({ default: m.FuelRequestPage })));
const ShowcasePage = lazy(() => import('./components/showcase/ShowcasePage').then(m => ({ default: m.ShowcasePage })));
const TicketVerifyPage = lazy(() => import('./components/TicketVerifyPage').then(m => ({ default: m.TicketVerifyPage })));
const RomboChat = lazy(() => import('./components/RomboChat').then(m => ({ default: m.RomboChat })));

// Lazy-loaded ERP modules (code-split per module so initial load is fast)
const BiDashboard = lazy(() => import('./components/BiDashboard').then(m => ({ default: m.BiDashboard })));
const WbsModule = lazy(() => import('./components/WbsModule').then(m => ({ default: m.WbsModule })));
const FinancesModule = lazy(() => import('./components/FinancesModule').then(m => ({ default: m.FinancesModule })));
const AccountingModule = lazy(() => import('./components/AccountingModule').then(m => ({ default: m.AccountingModule })));
const RrhhModule = lazy(() => import('./components/RrhhModule').then(m => ({ default: m.RrhhModule })));
const LogisticsModule = lazy(() => import('./components/LogisticsModule').then(m => ({ default: m.LogisticsModule })));
const FleetModule = lazy(() => import('./components/FleetModule').then(m => ({ default: m.FleetModule })));
const FuelModule = lazy(() => import('./components/FuelModule').then(m => ({ default: m.FuelModule })));
const CertificationsModule = lazy(() => import('./components/CertificationsModule').then(m => ({ default: m.CertificationsModule })));
const FieldModule = lazy(() => import('./components/FieldModule').then(m => ({ default: m.FieldModule })));
const ObligationsModule = lazy(() => import('./components/ObligationsModule').then(m => ({ default: m.ObligationsModule })));
const PurchasesModule = lazy(() => import('./components/PurchasesModule').then(m => ({ default: m.PurchasesModule })));
const DocumentsModule = lazy(() => import('./components/DocumentsModule').then(m => ({ default: m.DocumentsModule })));
const LiquidityDashboard = lazy(() => import('./components/LiquidityDashboard').then(m => ({ default: m.LiquidityDashboard })));
const InventoryModule = lazy(() => import('./components/InventoryModule').then(m => ({ default: m.InventoryModule })));
const MonthlyReportModule = lazy(() => import('./components/MonthlyReportModule').then(m => ({ default: m.MonthlyReportModule })));
const PurchaseRequestsModule = lazy(() => import('./components/PurchaseRequestsModule').then(m => ({ default: m.PurchaseRequestsModule })));
const SafetyModule = lazy(() => import('./components/SafetyModule').then(m => ({ default: m.SafetyModule })));
const InspectionsModule = lazy(() => import('./components/InspectionsModule').then(m => ({ default: m.InspectionsModule })));
const RFIModule = lazy(() => import('./components/RFIModule').then(m => ({ default: m.RFIModule })));
const ExpensesModule = lazy(() => import('./components/ExpensesModule').then(m => ({ default: m.ExpensesModule })));
const PaymentsModule = lazy(() => import('./components/PaymentsModule').then(m => ({ default: m.PaymentsModule })));
const WorkerPaymentsModule = lazy(() => import('./components/WorkerPaymentsModule').then(m => ({ default: m.WorkerPaymentsModule })));
const ProjectBudgetModule = lazy(() => import('./components/ProjectBudgetModule').then(m => ({ default: m.ProjectBudgetModule })));
const BudgetLandingModule = lazy(() => import('./components/BudgetLandingModule').then(m => ({ default: m.BudgetLandingModule })));
const GerenciaLandingModule = lazy(() => import('./components/GerenciaLandingModule').then(m => ({ default: m.GerenciaLandingModule })));
const OpportunitiesModule = lazy(() => import('./components/OpportunitiesModule').then(m => ({ default: m.OpportunitiesModule })));
const NonConformitiesModule = lazy(() => import('./components/NonConformitiesModule').then(m => ({ default: m.NonConformitiesModule })));
const PurchaseOrdersModule = lazy(() => import('./components/PurchaseOrdersModule').then(m => ({ default: m.PurchaseOrdersModule })));
const WeeklyOrderNotesModule = lazy(() => import('./components/WeeklyOrderNotesModule').then(m => ({ default: m.WeeklyOrderNotesModule })));
const PurchasesInboxModule = lazy(() => import('./components/PurchasesInboxModule').then(m => ({ default: m.PurchasesInboxModule })));
const SupplierEvalModule = lazy(() => import('./components/SupplierEvalModule').then(m => ({ default: m.SupplierEvalModule })));
const PaymentOrdersTab = lazy(() => import('./components/purchases/PaymentOrdersTab').then(m => ({ default: m.PaymentOrdersTab })));
const GuideModule = lazy(() => import('./components/GuideModule').then(m => ({ default: m.GuideModule })));
const ManualModule = lazy(() => import('./components/ManualModule').then(m => ({ default: m.ManualModule })));
const ImplementationModule = lazy(() => import('./components/ImplementationModule').then(m => ({ default: m.ImplementationModule })));
const UserManagementModule = lazy(() => import('./components/UserManagementModule').then(m => ({ default: m.UserManagementModule })));
const UserActivityModule = lazy(() => import('./components/UserActivityModule').then(m => ({ default: m.UserActivityModule })));
const CommunicationsModule = lazy(() => import('./components/CommunicationsModule').then(m => ({ default: m.CommunicationsModule })));
const WeeklyReportModule = lazy(() => import('./components/WeeklyReportModule').then(m => ({ default: m.WeeklyReportModule })));
const ScopeChangesModule = lazy(() => import('./components/ScopeChangesModule').then(m => ({ default: m.ScopeChangesModule })));
const QualityModule = lazy(() => import('./components/QualityModule').then(m => ({ default: m.QualityModule })));

// Gerencia de Obras - 6 Grupos Oficiales
const PanelObrasModule = lazy(() => import('./components/obra/PanelObrasModule').then(m => ({ default: m.PanelObrasModule })));
const GestionObraModule = lazy(() => import('./components/obra/GestionObraModule').then(m => ({ default: m.GestionObraModule })));
const RecursosAbastecimientoModule = lazy(() => import('./components/obra/RecursosAbastecimientoModule').then(m => ({ default: m.RecursosAbastecimientoModule })));
const CalidadSeguridadMejoraModule = lazy(() => import('./components/obra/CalidadSeguridadMejoraModule').then(m => ({ default: m.CalidadSeguridadMejoraModule })));
const GestionEconomicaModule = lazy(() => import('./components/obra/GestionEconomicaModule').then(m => ({ default: m.GestionEconomicaModule })));
const DocumentacionComunicacionModule = lazy(() => import('./components/obra/DocumentacionComunicacionModule').then(m => ({ default: m.DocumentacionComunicacionModule })));

// Gerencia de Logística - Centro de Control Operativo
const LogisticsHomeModule = lazy(() => import('./components/logistics/LogisticsHomeModule').then(m => ({ default: m.LogisticsHomeModule })));

const ModuleFallback = () => (
  <div className="flex flex-col items-center justify-center py-20 gap-3">
    <div className="w-8 h-8 border-[3px] border-slate-200 border-t-ecar-blue rounded-full animate-spin" />
    <p className="text-xs font-medium text-slate-400">Cargando módulo...</p>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 2, // 2 min
      retry: 1,
    },
  },
});

function getPublicRoute(): { type: 'checkin_attendance' } | { type: 'manual_attendance' } | { type: 'checkin_vehicle'; vehicleId: string } | { type: 'mesa_tecnica' } | { type: 'tracking' } | { type: 'fuel_request' } | { type: 'showcase' } | { type: 'verify_ticket' } | null {
  const path = window.location.pathname;
  if (path === '/verificar' || path === '/verificar/') {
    return { type: 'verify_ticket' };
  }
  if (path === '/paginaweb' || path === '/paginaweb/' || path === '/showcase' || path === '/showcase/' || path === '/web' || path === '/web/') {
    return { type: 'showcase' };
  }
  if (path === '/fuel-request' || path === '/fuel-request/' || path === '/solicitud-combustible' || path === '/solicitud-combustible/') {
    return { type: 'fuel_request' };
  }
  if (path === '/tracking' || path === '/tracking/') {
    return { type: 'tracking' };
  }
  if (path === '/presentacion-mesa-tecnica' || path === '/presentacion-mesa-tecnica/') {
    return { type: 'mesa_tecnica' };
  }
  const vehicleMatch = path.match(/^\/checkin\/([0-9a-f-]{36})$/i);
  if (vehicleMatch) {
    return { type: 'checkin_vehicle', vehicleId: vehicleMatch[1] };
  }
  if (path === '/checkin' || path === '/checkin/' || path === '/fichar' || path === '/fichar/') {
    return { type: 'checkin_attendance' };
  }
  if (path === '/fichar-manual' || path === '/fichar-manual/') {
    return { type: 'manual_attendance' };
  }
  return null;
}

function AppContent() {
  const { user, loading, isModuleHidden } = useAuth();
  const { activeModule, setActiveModule } = useAppStore();

  // Activate background sync for offline daily reports
  useOfflineSync();

  // Guard against navigating to hidden modules
  useEffect(() => {
    if (user && isModuleHidden(activeModule)) {
      setActiveModule('bi');
    }
  }, [user, activeModule, isModuleHidden, setActiveModule]);

  // Public routes (no auth required)
  const publicRoute = getPublicRoute();
  if (publicRoute) {
    return (
      <Suspense fallback={<ModuleFallback />}>
        {publicRoute.type === 'verify_ticket' && <TicketVerifyPage />}
        {publicRoute.type === 'showcase' && <ShowcasePage />}
        {publicRoute.type === 'fuel_request' && <FuelRequestPage />}
        {publicRoute.type === 'tracking' && <VehicleTrackingPage />}
        {publicRoute.type === 'mesa_tecnica' && <MesaTecnicaPresentation />}
        {publicRoute.type === 'checkin_vehicle' && <VehicleCheckInPage vehicleId={publicRoute.vehicleId} />}
        {publicRoute.type === 'manual_attendance' && <ManualCheckInPage />}
        {publicRoute.type === 'checkin_attendance' && <CheckInPage />}
      </Suspense>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-ecar-blue rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500 text-sm font-medium">Cargando ECAR...</p>
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  const renderModule = () => {
    if (isModuleHidden(activeModule)) {
      return <BiDashboard />;
    }
    switch (activeModule) {
      case 'bi': return <BiDashboard />;
      case 'liquidity': return <LiquidityDashboard />;
      case 'wbs': return <WbsModule />;
      case 'invoicing': return <AccountingModule />;
      case 'purchases': return <PurchasesModule />;
      case 'finances': return <FinancesModule />;
      case 'obligations': return <ObligationsModule />;
      case 'rrhh': return <RrhhModule />;
      case 'inventory': return <InventoryModule initialTab="stock" />;
      case 'tools': return <InventoryModule initialTab="tools" />;
      case 'monthly_report': return <MonthlyReportModule />;
      case 'purchase_requests': return <PurchaseRequestsModule />;
      case 'weekly_order_notes': return <WeeklyOrderNotesModule onNavigate={(m) => setActiveModule(m as any)} />;
      case 'purchases_inbox': return <PurchasesInboxModule onNavigate={(m) => setActiveModule(m as any)} />;
      case 'logistics': return <LogisticsModule />;
      case 'fleet': return <FleetModule />;
      case 'fuel': return <FuelModule />;
      case 'certifications': return <CertificationsModule />;
      case 'field': return <FieldModule />;
      case 'safety': return <SafetyModule />;
      case 'inspections': return <InspectionsModule />;
      case 'rfi': return <RFIModule />;
      case 'expenses': return <ExpensesModule />;
      case 'payments': return <PaymentsModule />;
      case 'worker_payments': return <WorkerPaymentsModule />;
      case 'project_budget': return <ProjectBudgetModule />;
      case 'opportunities': return <OpportunitiesModule />;
      case 'budget_landing': return <BudgetLandingModule />;
      case 'compras_intro': return <GerenciaLandingModule gerenciaKey="compras" />;
      case 'logistics_intro': return <LogisticsHomeModule />;
      case 'obra_intro': return <GerenciaLandingModule gerenciaKey="obra" />;
      case 'finanzas_intro': return <GerenciaLandingModule gerenciaKey="finanzas" />;
      case 'rrhh_intro': return <GerenciaLandingModule gerenciaKey="rrhh" />;
      case 'nonconformities': return <NonConformitiesModule />;
      case 'purchase_orders': return <PurchaseOrdersModule />;
      case 'payment_orders': return <div className="p-2 md:p-6 w-full max-w-7xl mx-auto"><PaymentOrdersTab /></div>;
      case 'supplier_eval': return <SupplierEvalModule />;
      case 'documents': return <DocumentsModule />;
      case 'guide': return <GuideModule />;
      case 'manual': return <ManualModule />;
      case 'implementation': return <ImplementationModule />;
      case 'user_management': return <UserManagementModule />;
      case 'user_activity': return <UserActivityModule />;
      case 'communications': return <CommunicationsModule />;
      case 'weekly_report': return <WeeklyReportModule />;
      case 'scope_changes': return <ScopeChangesModule />;
      case 'quality': return <QualityModule />;
      case 'obra_panel': return <PanelObrasModule />;
      case 'obra_gestion': return <GestionObraModule />;
      case 'obra_recursos': return <RecursosAbastecimientoModule />;
      case 'obra_calidad': return <CalidadSeguridadMejoraModule />;
      case 'obra_economia': return <GestionEconomicaModule />;
      case 'obra_documentacion': return <DocumentacionComunicacionModule />;
      default: return <BiDashboard />;
    }
  };

  return (
    <>
      <ActivityTracker />
      <Layout>
        <Suspense fallback={<ModuleFallback />}>
          {renderModule()}
        </Suspense>
      </Layout>
      <Suspense fallback={null}>
        <RomboChat />
      </Suspense>
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
