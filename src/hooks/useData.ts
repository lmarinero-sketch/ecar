import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase, ECAR_TENANT_ID } from '../lib/supabase';
import type {
  Employee, Project, UnionCategory, Shift, AttendanceRecord,
  Obligation, Invoice, Supplier, PurchaseInvoice, Cheque,
  PayrollPeriod, FixedExpense, EmployeeDocument, ProjectDocument, LetterTemplate,
  WbsElement, DocumentRequest, Profile, ProjectFeedback,
  NotificationContact, NotificationReminder, NotificationLog,
  BankAccount, CashMovement, MonthlySnapshot, ProjectCertificate, SystemSetting, PaymentRecord,
  InventoryItem, InventoryMovement, ToolAssignment, WarehouseShelf, InventoryDeposit, InventoryCategory,
  PurchaseRequest, PurchaseRequestItem,
  ParteDiario, ParteDiarioFoto, ParteDiarioSolicitud, ParteDiarioPersonal, ParteDiarioEquipo,
  SeguridadIncidente, SeguridadObservacion,
  Inspeccion, PunchListItem, ConsultaObra,
  GastoItem, GastoRegistro,
  EmployeeAbsence, EmployeeAdvance, SalaryHistoryEntry, DailyTask,
  BudgetResource, Budget, BudgetSection, BudgetItem, BudgetFile,
  FuelVehicle, FuelLoad, FuelBatanMovement, FuelMonthlyReconciliation,
  VehicleDailyReport,
  Opportunity, PurchaseOrder, SupplierEvaluation, NonConformity, ScopeChange,

  LogisticsDelivery, LogisticsDeliveryItem, LogisticsMaintenanceLog,
  EmployeePPEDelivery, LegalEntity,
  FleetMaintenanceOrder, FleetTire,
  QualityChecklist,
  PurchaseInvoiceItem, InventoryItemPriceHistory,
  SupplierPayment,
  ObraSector, ObraControlTarea,
  ObraActividadCatalogo, ObraCuadrilla, SeguridadInformeSemanal,
  WeeklyOrderNote, WeeklyOrderNoteItem, WeeklyOrderNoteQuote
} from '../lib/types';

// ========== PROJECTS ==========
export function useProjects() {
  return useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data, error } = await supabase.from('projects').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Project[];
    },
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (project: Partial<Project>) => {
      const { data, error } = await supabase.from('projects').insert({ ...project, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useUpdateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { id: string, updates: Partial<Project> }) => {
      const { data, error } = await supabase.from('projects').update(params.updates).eq('id', params.id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('projects').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['wbs_elements'] });
    },
  });
}

// ========== EMPLOYEES
export function useDriverKpis() {
  return useQuery({
    queryKey: ['driver_kpis'],
    queryFn: async () => {
      const { data, error } = await supabase.rpc('get_drivers_kpis');
      if (error) throw error;
      return data as { driver_name: string; safety_score: number; efficiency_km_l: number }[];
    },
  });
}

export function useEmployees() {
  return useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('*, category:union_categories(*), project:projects(*)')
        .order('full_name');
      if (error) throw error;
      return data as Employee[];
    },
  });
}

export function useCreateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (emp: Partial<Employee>) => {
      const { data, error } = await supabase.from('employees').insert({ ...emp, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export function useUpdateEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Employee> & { id: string }) => {
      const { error } = await supabase.from('employees').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
}

export function useDeleteEmployee() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('employees').update({ employment_status: 'terminated', termination_date: new Date().toISOString().split('T')[0] }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employees'] }),
  });
}

// ========== EMPLOYEE PPE DELIVERIES ==========
export function useEmployeePPE(employeeId?: string | null) {
  return useQuery({
    queryKey: ['employee_ppe_deliveries', employeeId || 'all'],
    queryFn: async () => {
      let q = supabase
        .from('employee_ppe_deliveries')
        .select('*, employee:employees(id, full_name, legajo, dni)')
        .order('delivery_date', { ascending: false });

      if (employeeId) {
        q = q.eq('employee_id', employeeId);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data as (EmployeePPEDelivery & { employee?: { id: string; full_name: string; legajo?: string; dni?: string } })[];
    },
  });
}

export function useCreateEmployeePPE() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ppe: Partial<EmployeePPEDelivery>) => {
      const { data, error } = await supabase
        .from('employee_ppe_deliveries')
        .insert({ ...ppe, tenant_id: ECAR_TENANT_ID })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee_ppe_deliveries'] });
    },
  });
}

export function useUpdateEmployeePPE() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...ppe }: Partial<EmployeePPEDelivery> & { id: string }) => {
      const { data, error } = await supabase
        .from('employee_ppe_deliveries')
        .update(ppe)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employee_ppe_deliveries'] });
    },
  });
}

export function useDeleteEmployeePPE() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: string, employee_id?: string }) => {
      const { error } = await supabase.from('employee_ppe_deliveries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee_ppe_deliveries'] }),
  });
}

// ========== UNION CATEGORIES ==========
export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const { data, error } = await supabase.from('union_categories').select('*').eq('is_current', true).order('name');
      if (error) throw error;
      return data as UnionCategory[];
    },
  });
}

export function useAllCategoriesHistory() {
  return useQuery({
    queryKey: ['categories_history'],
    queryFn: async () => {
      const { data, error } = await supabase.from('union_categories').select('*').order('name').order('effective_from', { ascending: false });
      if (error) throw error;
      return data as UnionCategory[];
    },
  });
}

export function useCreateCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cat: { name: string; hourly_rate_ars: number; daily_rate_ars: number }) => {
      const { data, error } = await supabase.from('union_categories').insert({
        ...cat, tenant_id: ECAR_TENANT_ID, is_current: true,
        effective_from: new Date().toISOString().split('T')[0],
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); qc.invalidateQueries({ queryKey: ['categories_history'] }); },
  });
}

export function useUpdateCategoryRate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, hourly_rate_ars, daily_rate_ars }: { id: string; hourly_rate_ars: number; daily_rate_ars: number }) => {
      // 1. Get old category
      const { data: old, error: fetchErr } = await supabase.from('union_categories').select('*').eq('id', id).single();
      if (fetchErr) throw fetchErr;
      const today = new Date().toISOString().split('T')[0];
      // 2. Archive old (set effective_to, is_current=false)
      const { error: archiveErr } = await supabase.from('union_categories').update({ is_current: false, effective_to: today, updated_at: new Date().toISOString() }).eq('id', id);
      if (archiveErr) throw archiveErr;
      // 3. Create new version
      const { error: createErr } = await supabase.from('union_categories').insert({
        tenant_id: old.tenant_id, name: old.name,
        hourly_rate_ars, daily_rate_ars,
        effective_from: today, is_current: true,
      });
      if (createErr) throw createErr;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); qc.invalidateQueries({ queryKey: ['categories_history'] }); },
  });
}

export function useDeleteCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('union_categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['categories'] }); qc.invalidateQueries({ queryKey: ['categories_history'] }); },
  });
}

// ========== SHIFTS ==========
export function useShifts() {
  return useQuery({
    queryKey: ['shifts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('shifts').select('*').order('start_time');
      if (error) throw error;
      return data as Shift[];
    },
  });
}

// ========== ATTENDANCE ==========
export function useAttendance(startDate: string, endDate: string) {
  return useQuery({
    queryKey: ['attendance', startDate, endDate],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('attendance_records')
        .select('*, employee:employees(id, full_name, cuil)')
        .gte('record_date', startDate)
        .lte('record_date', endDate)
        .order('record_date');
      if (error) throw error;
      return data as AttendanceRecord[];
    },
  });
}

export function useCreateAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (record: Partial<AttendanceRecord>) => {
      const { error } = await supabase.from('attendance_records').insert(record);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
}

export function useUpdateAttendance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<AttendanceRecord> & { id: string }) => {
      const { error } = await supabase.from('attendance_records').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
}

export function useBulkCheckout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ date, checkoutTime, ids }: { date: string, checkoutTime: string, ids: string[] }) => {
      const { error } = await supabase.from('attendance_records')
        .update({ clock_out: checkoutTime })
        .in('id', ids)
        .eq('record_date', date)
        .is('clock_out', null);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['attendance'] }),
  });
}

// ========== OBLIGATIONS ==========
export function useObligations() {
  return useQuery({
    queryKey: ['obligations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('obligations')
        .select('*, payments:obligation_payments(*)')
        .order('due_day_of_month');
      if (error) throw error;
      return data as Obligation[];
    },
  });
}

export function useCreateObligation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (obl: Partial<Obligation>) => {
      const { error } = await supabase.from('obligations').insert({ ...obl, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['obligations'] }),
  });
}

export function useUpdateObligation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Obligation> & { id: string }) => {
      const { error } = await supabase.from('obligations').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['obligations'] }),
  });
}

export function useDeleteObligation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('obligations').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['obligations'] }),
  });
}

// ========== INVOICES ==========
export function useInvoices() {
  return useQuery({
    queryKey: ['invoices'],
    queryFn: async () => {
      const { data, error } = await supabase.from('invoices').select('*, items:invoice_items(*)').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Invoice[];
    },
  });
}

export function useCreateInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ items, ...invoice }: Partial<Invoice> & { items?: Partial<InvoiceItem>[] }) => {
      const { data, error } = await supabase.from('invoices').insert({ ...invoice, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      if (items?.length) {
        const { error: itemError } = await supabase.from('invoice_items').insert(items.map(i => ({ ...i, invoice_id: data.id })));
        if (itemError) throw itemError;
      }
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['invoices'] }),
  });
}

// ========== SUPPLIERS ==========
export function useSuppliers() {
  return useQuery({
    queryKey: ['suppliers'],
    queryFn: async () => {
      const { data, error } = await supabase.from('suppliers').select('*').order('name');
      if (error) throw error;
      return data as Supplier[];
    },
  });
}

export function useCreateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sup: Partial<Supplier>) => {
      const { error } = await supabase.from('suppliers').insert({ ...sup, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}

export function useUpdateSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Supplier> & { id: string }) => {
      const { error } = await supabase.from('suppliers').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}

export function useDeleteSupplier() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('suppliers').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['suppliers'] }),
  });
}

// ========== SUPPLIER PAYMENTS & CHECKING ACCOUNTS ==========
export function useSupplierPayments(supplierId?: string) {
  return useQuery({
    queryKey: ['supplier_payments', supplierId || 'all'],
    queryFn: async () => {
      let query = supabase
        .from('supplier_payments')
        .select(`
          *,
          supplier:suppliers(*),
          cheque:cheques(*),
          purchase_invoice:purchase_invoices(*)
        `)
        .order('payment_date', { ascending: false });

      if (supplierId) {
        query = query.eq('supplier_id', supplierId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as SupplierPayment[];
    },
  });
}

export type CreateSupplierPaymentParams = {
  supplier_id: string;
  payment_date: string;
  payment_method: 'cheque_issued' | 'cheque_third_party' | 'transfer' | 'cash';
  amount_ars: number;
  purchase_invoice_id?: string | null;
  bank_account_id?: string | null;
  receipt_number?: string | null;
  notes?: string | null;
  cheque_number?: string;
  bank_name?: string;
  due_date?: string;
  issue_date?: string;
  issuer_company?: string;
  cheque_type?: 'physical' | 'echeq';
  third_party_cheque_id?: string;
};

export function useCreateSupplierPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateSupplierPaymentParams) => {
      let linkedChequeId: string | null = null;

      // 1. If paying with a newly issued cheque
      if (payload.payment_method === 'cheque_issued') {
        if (!payload.cheque_number || !payload.bank_name) {
          throw new Error('Debe especificar número de cheque y banco emisor.');
        }
        const { data: sup } = await supabase.from('suppliers').select('name').eq('id', payload.supplier_id).single();
        const supplierName = sup?.name || 'Proveedor';

        const { data: createdCheque, error: chError } = await supabase
          .from('cheques')
          .insert({
            tenant_id: ECAR_TENANT_ID,
            cheque_number: payload.cheque_number.trim(),
            bank_name: payload.bank_name.trim(),
            type: payload.cheque_type || 'physical',
            direction: 'payable',
            beneficiary_or_issuer: supplierName,
            issuer_company: payload.issuer_company || 'ECAR SAS',
            amount_ars: payload.amount_ars,
            issue_date: payload.issue_date || payload.payment_date,
            due_date: payload.due_date || payload.payment_date,
            status: 'pending',
            linked_purchase_invoice_id: payload.purchase_invoice_id || null
          })
          .select()
          .single();

        if (chError) throw chError;
        linkedChequeId = createdCheque.id;

        // Log audit
        await supabase.from('cheque_audit_logs').insert({
          cheque_id: createdCheque.id,
          action: 'created',
          user_name: 'Sistema / Compras',
          snapshot: createdCheque
        });
      } else if (payload.payment_method === 'cheque_third_party' && payload.third_party_cheque_id) {
        linkedChequeId = payload.third_party_cheque_id;
        await supabase.from('cheques').update({
          status: 'cashed'
        }).eq('id', payload.third_party_cheque_id);

        await supabase.from('cheque_audit_logs').insert({
          cheque_id: payload.third_party_cheque_id,
          action: 'status_changed',
          user_name: 'Sistema / Compras (Endosado a Proveedor)',
          changes: { status: { old: 'pending', new: 'cashed' } }
        });
      }

      // 2. Insert into supplier_payments
      const { data: paymentRecord, error: payError } = await supabase
        .from('supplier_payments')
        .insert({
          tenant_id: ECAR_TENANT_ID,
          supplier_id: payload.supplier_id,
          payment_date: payload.payment_date,
          payment_method: payload.payment_method,
          amount_ars: payload.amount_ars,
          cheque_id: linkedChequeId,
          purchase_invoice_id: payload.purchase_invoice_id || null,
          bank_account_id: payload.bank_account_id || null,
          receipt_number: payload.receipt_number || null,
          notes: payload.notes || null,
        })
        .select()
        .single();

      if (payError) throw payError;

      // 3. Update invoice payment_status if assigned
      if (payload.purchase_invoice_id) {
        await supabase
          .from('purchase_invoices')
          .update({ payment_status: 'paid' })
          .eq('id', payload.purchase_invoice_id);
      }

      return paymentRecord;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['supplier_payments'] });
      qc.invalidateQueries({ queryKey: ['suppliers'] });
      qc.invalidateQueries({ queryKey: ['cheques'] });
      qc.invalidateQueries({ queryKey: ['purchase_invoices'] });
    },
  });
}

// ========== LEGAL ENTITIES ==========
export function useLegalEntities() {
  return useQuery({
    queryKey: ['legal_entities'],
    queryFn: async () => {
      const { data, error } = await supabase.from('legal_entities').select('*').order('name');
      if (error) throw error;
      return data as LegalEntity[];
    },
  });
}

export function useCreateLegalEntity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entity: Partial<LegalEntity>) => {
      const { data, error } = await supabase.from('legal_entities').insert({ ...entity, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['legal_entities'] }),
  });
}

export function useUpdateLegalEntity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<LegalEntity> & { id: string }) => {
      const { error } = await supabase.from('legal_entities').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['legal_entities'] }),
  });
}

export function useDeleteLegalEntity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('legal_entities').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['legal_entities'] }),
  });
}

// ========== PURCHASE INVOICES ==========
export function usePurchaseInvoices() {
  return useQuery({
    queryKey: ['purchase_invoices'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_invoices')
        .select('*, supplier:suppliers(*), allocations:purchase_invoice_allocations(*), legal_entity:legal_entities(*), items:purchase_invoice_items(*, inventory_item:inventory_items(*)), uploader:profiles!purchase_invoices_uploaded_by_fkey(full_name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as PurchaseInvoice[];
    },
  });
}

export function usePurchaseInvoiceItems(invoiceId?: string) {
  return useQuery({
    queryKey: ['purchase_invoice_items', invoiceId],
    queryFn: async () => {
      let q = supabase
        .from('purchase_invoice_items')
        .select('*, inventory_item:inventory_items(*)');
      if (invoiceId) {
        q = q.eq('invoice_id', invoiceId);
      }
      const { data, error } = await q.order('created_at', { ascending: true });
      if (error) throw error;
      return data as PurchaseInvoiceItem[];
    },
    enabled: !!invoiceId || invoiceId === undefined,
  });
}

export function useItemPriceHistory(itemId?: string) {
  return useQuery({
    queryKey: ['inventory_item_price_history', itemId],
    queryFn: async () => {
      let q = supabase
        .from('inventory_item_price_history')
        .select('*, item:inventory_items(*), supplier:suppliers(*)');
      if (itemId) {
        q = q.eq('item_id', itemId);
      }
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return data as InventoryItemPriceHistory[];
    },
  });
}

export function useAllPriceHistories(enabled = true) {
  return useQuery({
    queryKey: ['all_price_histories'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_item_price_history')
        .select('*, item:inventory_items(*), supplier:suppliers(*)')
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as InventoryItemPriceHistory[];
    },
  });
}

export function usePaginatedPriceHistories(page: number, pageSize = 50, enabled = true) {
  return useQuery({
    queryKey: ['all_price_histories', 'paginated', page, pageSize],
    enabled,
    placeholderData: prev => prev,
    queryFn: async () => {
      const from = Math.max(0, (page - 1) * pageSize);
      const to = from + pageSize - 1;
      const { data, error, count } = await supabase
        .from('inventory_item_price_history')
        .select('*, item:inventory_items(id, name, item_code, barcode, unit, last_supplier_id), supplier:suppliers(id, name)', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);
      if (error) throw error;
      return {
        rows: (data || []) as InventoryItemPriceHistory[],
        totalCount: count ?? 0,
      };
    },
  });
}

export function useCreatePurchaseInvoiceWithItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      invoice: Partial<PurchaseInvoice>;
      items: Array<{
        inventory_item_id?: string | null;
        item_code?: string | null;
        description: string;
        quantity: number;
        unit: string;
        unit_price: number;
        discount_percentage: number;
        subtotal: number;
        iva_rate?: number;
        iva_amount?: number;
      }>;
      user_name?: string;
    }) => {
      const { invoice, items, user_name } = payload;
      const isCreditNote = (invoice.invoice_type || '').toUpperCase().startsWith('NC') ||
        (invoice.invoice_type || '').toUpperCase().includes('CREDITO');

      // 1. Insert invoice
      const { data: invData, error: invError } = await supabase
        .from('purchase_invoices')
        .insert({
          ...invoice,
          tenant_id: ECAR_TENANT_ID,
        })
        .select('*, supplier:suppliers(*)')
        .single();

      if (invError) throw invError;
      const invoiceId = invData.id;

      // 2. Process each item
      if (items && items.length > 0) {
        const invoiceItemsToInsert = [];

        for (const itm of items) {
          const itemId = itm.inventory_item_id;
          let prevPrice = 0;
          let currentStock = 0;

          // If inventory_item_id exists, fetch current details
          if (itemId) {
            const { data: existingItem } = await supabase
              .from('inventory_items')
              .select('id, name, unit_cost, current_stock')
              .eq('id', itemId)
              .maybeSingle();

            if (existingItem) {
              prevPrice = Number(existingItem.unit_cost) || 0;
              currentStock = Number(existingItem.current_stock) || 0;
            }
          }

          const ivaRate = itm.iva_rate !== undefined ? itm.iva_rate : 21;
          const ivaAmount = itm.iva_amount !== undefined ? itm.iva_amount : Math.round((itm.subtotal * (ivaRate / 100)) * 100) / 100;

          invoiceItemsToInsert.push({
            tenant_id: ECAR_TENANT_ID,
            invoice_id: invoiceId,
            inventory_item_id: itemId || null,
            item_code: itm.item_code || null,
            description: itm.description,
            quantity: itm.quantity,
            unit: itm.unit || 'unidad',
            unit_price: itm.unit_price,
            discount_percentage: itm.discount_percentage || 0,
            subtotal: itm.subtotal,
            iva_rate: ivaRate,
            iva_amount: ivaAmount,
            previous_price: prevPrice,
          });

          // If reception is enabled and item is linked to inventory
          if (invoice.has_reception && itemId) {
            const qty = Number(itm.quantity) || 0;
            // For credit note, it's an outgoing / return deduction; for regular invoice, it's incoming stock
            const stockDelta = isCreditNote ? -qty : qty;
            const newStock = Math.max(0, currentStock + stockDelta);

            // Update item stock and new unit cost
            const updatePayload: Record<string, unknown> = {
              current_stock: newStock,
              unit_cost: itm.unit_price,
            };
            if (invoice.supplier_id) {
              updatePayload.last_supplier_id = invoice.supplier_id;
            }

            await supabase
              .from('inventory_items')
              .update(updatePayload)
              .eq('id', itemId);

            // Create inventory movement
            await supabase
              .from('inventory_movements')
              .insert({
                tenant_id: ECAR_TENANT_ID,
                item_id: itemId,
                movement_type: isCreditNote ? 'out' : 'in',
                quantity: Math.abs(qty),
                notes: `${isCreditNote ? 'Nota de Crédito' : 'Ingreso por Compra'}: ${invoice.invoice_type || 'FC'} ${invoice.point_of_sale || '0001'}-${invoice.invoice_number || ''} | Proveedor: ${invData.supplier?.name || 'S/D'}${invoice.deposit_location ? ` | Depósito: ${invoice.deposit_location}` : ''}`,
                created_by: user_name || 'Compras',
              });

            // Create Price History Record if unit price changed or recorded
            const newPrice = Number(itm.unit_price) || 0;
            const priceDiffArs = prevPrice > 0 ? (newPrice - prevPrice) : 0;
            const priceDiffPct = prevPrice > 0 ? ((newPrice - prevPrice) / prevPrice) * 100 : 0;

            await supabase
              .from('inventory_item_price_history')
              .insert({
                tenant_id: ECAR_TENANT_ID,
                item_id: itemId,
                invoice_id: invoiceId,
                invoice_type: invoice.invoice_type || 'Factura',
                invoice_number: `${invoice.point_of_sale || '0001'}-${invoice.invoice_number || ''}`,
                supplier_id: invoice.supplier_id || null,
                supplier_name: invData.supplier?.name || 'Proveedor',
                old_price: prevPrice,
                new_price: newPrice,
                price_diff_ars: priceDiffArs,
                price_diff_pct: priceDiffPct,
                created_by: user_name || 'Compras',
                notes: `Comprobante ${invoice.invoice_type || 'FC'} ${invoice.point_of_sale || '0001'}-${invoice.invoice_number || ''}`,
              });
          }
        }

        if (invoiceItemsToInsert.length > 0) {
          const { error: itemsError } = await supabase
            .from('purchase_invoice_items')
            .insert(invoiceItemsToInsert);
          if (itemsError) console.error('Error inserting invoice items:', itemsError);
        }
      }

      return invData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase_invoices'] });
      queryClient.invalidateQueries({ queryKey: ['purchase_invoice_items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory_items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory_movements'] });
      queryClient.invalidateQueries({ queryKey: ['inventory_item_price_history'] });
      queryClient.invalidateQueries({ queryKey: ['all_price_histories'] });
    },
  });
}

export function useUpdatePurchaseInvoiceWithItems() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      invoiceId: string;
      invoice: Partial<PurchaseInvoice>;
      items: Array<{
        id?: string;
        inventory_item_id?: string | null;
        item_code?: string | null;
        description: string;
        quantity: number;
        unit: string;
        unit_price: number;
        discount_percentage: number;
        subtotal: number;
        iva_rate?: number;
        iva_amount?: number;
      }>;
      user_name?: string;
    }) => {
      const { invoiceId, invoice, items, user_name } = payload;
      const isCreditNote = (invoice.invoice_type || '').toUpperCase().startsWith('NC') ||
        (invoice.invoice_type || '').toUpperCase().includes('CREDITO');

      // 1. Update invoice
      const { data: invData, error: invError } = await supabase
        .from('purchase_invoices')
        .update(invoice)
        .eq('id', invoiceId)
        .select('*, supplier:suppliers(*)')
        .single();

      if (invError) throw invError;

      // 2. Clear old items and insert updated items
      await supabase.from('purchase_invoice_items').delete().eq('invoice_id', invoiceId);

      if (items && items.length > 0) {
        const invoiceItemsToInsert = [];

        for (const itm of items) {
          const itemId = itm.inventory_item_id;
          let prevPrice = 0;
          let currentStock = 0;

          if (itemId) {
            const { data: existingItem } = await supabase
              .from('inventory_items')
              .select('id, name, unit_cost, current_stock')
              .eq('id', itemId)
              .maybeSingle();

            if (existingItem) {
              prevPrice = Number(existingItem.unit_cost) || 0;
              currentStock = Number(existingItem.current_stock) || 0;
            }
          }

          const ivaRate = itm.iva_rate !== undefined ? itm.iva_rate : 21;
          const ivaAmount = itm.iva_amount !== undefined ? itm.iva_amount : Math.round((itm.subtotal * (ivaRate / 100)) * 100) / 100;

          invoiceItemsToInsert.push({
            tenant_id: ECAR_TENANT_ID,
            invoice_id: invoiceId,
            inventory_item_id: itemId || null,
            item_code: itm.item_code || null,
            description: itm.description,
            quantity: itm.quantity,
            unit: itm.unit || 'unidad',
            unit_price: itm.unit_price,
            discount_percentage: itm.discount_percentage || 0,
            subtotal: itm.subtotal,
            iva_rate: ivaRate,
            iva_amount: ivaAmount,
            previous_price: prevPrice,
          });

          // If reception is enabled and item is linked to inventory
          if (invoice.has_reception && itemId) {
            const qty = Number(itm.quantity) || 0;
            const stockDelta = isCreditNote ? -qty : qty;
            const newStock = Math.max(0, currentStock + stockDelta);

            const updatePayload: Record<string, unknown> = {
              current_stock: newStock,
              unit_cost: itm.unit_price,
            };
            if (invoice.supplier_id) {
              updatePayload.last_supplier_id = invoice.supplier_id;
            }

            await supabase
              .from('inventory_items')
              .update(updatePayload)
              .eq('id', itemId);

            const priceDiffArs = itm.unit_price - prevPrice;
            const priceDiffPct = prevPrice > 0 ? (priceDiffArs / prevPrice) * 100 : 0;

            await supabase
              .from('inventory_item_price_history')
              .insert({
                tenant_id: ECAR_TENANT_ID,
                item_id: itemId,
                invoice_id: invoiceId,
                invoice_type: invoice.invoice_type || 'COMPROBANTE COMPRA',
                invoice_number: `${invoice.point_of_sale || '0001'}-${invoice.invoice_number || ''}`,
                supplier_id: invoice.supplier_id || null,
                supplier_name: invData?.supplier?.name || null,
                old_price: prevPrice,
                new_price: itm.unit_price,
                price_diff_ars: priceDiffArs,
                price_diff_pct: priceDiffPct,
                created_by: user_name || 'Sistema',
                notes: `Comprobante ${invoice.invoice_type || 'FC'} ${invoice.point_of_sale || '0001'}-${invoice.invoice_number || ''}`,
              });
          }
        }

        if (invoiceItemsToInsert.length > 0) {
          const { error: itemsError } = await supabase
            .from('purchase_invoice_items')
            .insert(invoiceItemsToInsert);
          if (itemsError) console.error('Error inserting updated invoice items:', itemsError);
        }
      }

      return invData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchase_invoices'] });
      queryClient.invalidateQueries({ queryKey: ['purchase_invoice_items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory_items'] });
      queryClient.invalidateQueries({ queryKey: ['inventory_movements'] });
      queryClient.invalidateQueries({ queryKey: ['inventory_item_price_history'] });
      queryClient.invalidateQueries({ queryKey: ['all_price_histories'] });
    },
  });
}

export function useUpdateInvoiceAllocations() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ invoice_id, allocations }: { invoice_id: string; allocations: any[] }) => {
      // Delete old allocations for this invoice
      const { error: deleteErr } = await supabase.from('purchase_invoice_allocations').delete().eq('invoice_id', invoice_id);
      if (deleteErr) throw deleteErr;

      // Insert new allocations
      if (allocations.length > 0) {
        const { error: insertErr } = await supabase.from('purchase_invoice_allocations').insert(allocations);
        if (insertErr) throw insertErr;
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['purchase_invoices'] }),
  });
}

// ========== CHEQUES ==========
export function useCheques() {
  return useQuery({
    queryKey: ['cheques'],
    queryFn: async () => {
      const { data, error } = await supabase.from('cheques').select('*').order('due_date');
      if (error) throw error;
      return data as Cheque[];
    },
  });
}

export function useCreateCheque() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cheque: Partial<Cheque>) => {
      const { error } = await supabase.from('cheques').insert({ ...cheque, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },

    onSuccess: () => qc.invalidateQueries({ queryKey: ['cheques'] }),
  });
}

export function useUpdateCheque() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Cheque> & { id: string }) => {
      const { data, error } = await supabase.from('cheques').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cheques'] }),
  });
}

export function useDeleteCheque() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cheques').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cheques'] }),
  });
}

export function useCreateChequeAuditLog() {
  return useMutation({
    mutationFn: async (log: {
      cheque_id: string | null;
      action: 'created' | 'updated' | 'deleted' | 'status_changed';
      user_id: string | null;
      user_name: string;
      changes?: Record<string, { old: unknown; new: unknown }>;
      snapshot?: Record<string, unknown>;
    }) => {
      const { error } = await supabase.from('cheque_audit_log').insert({
        tenant_id: ECAR_TENANT_ID,
        ...log,
      });
      if (error) throw error;
    },
  });
}

export function useChequeAuditLog(chequeId: string | null) {
  return useQuery({
    queryKey: ['cheque_audit_log', chequeId],
    enabled: !!chequeId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('cheque_audit_log')
        .select('*')
        .eq('cheque_id', chequeId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

// ========== PAYROLL ==========
export function usePayrollPeriods() {
  return useQuery({
    queryKey: ['payroll_periods'],
    queryFn: async () => {
      const { data, error } = await supabase.from('payroll_periods').select('*, lines:payroll_lines(*, employee:employees(id, full_name))').order('start_date', { ascending: false });
      if (error) throw error;
      return data as PayrollPeriod[];
    },
  });
}

// ========== FIXED EXPENSES ==========
export function useFixedExpenses() {
  return useQuery({
    queryKey: ['fixed_expenses'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fixed_expenses').select('*, supplier:suppliers(*)').order('service_type');
      if (error) throw error;
      return data as FixedExpense[];
    },
  });
}

// ========== EMPLOYEE DOCUMENTS ==========
export function useEmployeeDocuments(employeeId: string) {
  return useQuery({
    queryKey: ['employee_documents', employeeId],
    queryFn: async () => {
      const { data, error } = await supabase.from('employee_documents').select('*').eq('employee_id', employeeId).order('created_at', { ascending: false });
      if (error) throw error;
      return data as EmployeeDocument[];
    },
    enabled: !!employeeId,
  });
}

export function useUploadDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ employeeId, file, docType, title }: { employeeId: string; file: File; docType: string; title: string }) => {
      // 1. Upload file to Storage

      const filePath = `${employeeId}/${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      const { error: uploadError } = await supabase.storage.from('legajos').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) throw uploadError;

      // 2. Get signed URL (works even if bucket is not public)
      const { data: signedData, error: signedError } = await supabase.storage.from('legajos').createSignedUrl(filePath, 31536000); // 1 year
      const fileUrl = signedError ? supabase.storage.from('legajos').getPublicUrl(filePath).data.publicUrl : signedData.signedUrl;

      // 3. Create document record
      const { error: dbError } = await supabase.from('employee_documents').insert({
        employee_id: employeeId,
        doc_type: docType,
        title,
        file_url: fileUrl,
        document_date: new Date().toISOString().split('T')[0],
      });
      if (dbError) throw dbError;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee_documents'] }),
  });
}

// ========== PROJECT DOCUMENTS ==========
export function useProjectDocuments(projectId: string) {
  return useQuery({
    queryKey: ['project_documents', projectId],
    queryFn: async () => {
      const { data, error } = await supabase.from('project_documents').select('*').eq('project_id', projectId).order('created_at', { ascending: false });
      if (error) throw error;
      return data as ProjectDocument[];
    },
    enabled: !!projectId,
  });
}

export function useUploadProjectDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ projectId, file, category }: { projectId: string; file: File; category: string }) => {
      const filePath = `${projectId}/${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      const { error: uploadError } = await supabase.storage.from('project-documents').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase.from('project_documents').insert({
        project_id: projectId,
        file_path: filePath,
        file_name: file.name,
        file_type: file.type || null,
        file_size: file.size,
        category,
        tenant_id: ECAR_TENANT_ID
      });
      if (dbError) throw dbError;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project_documents'] }),
  });
}

export function useDeleteProjectDocument() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, filePath }: { id: string; filePath: string }) => {
      const { error: storageError } = await supabase.storage.from('project-documents').remove([filePath]);
      if (storageError) throw storageError;

      const { error } = await supabase.from('project_documents').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project_documents'] }),
  });
}

// ========== LETTER TEMPLATES ==========
export function useLetterTemplates() {
  return useQuery({
    queryKey: ['letter_templates'],
    queryFn: async () => {
      const { data, error } = await supabase.from('letter_templates').select('*').order('name');
      if (error) throw error;
      return data as LetterTemplate[];
    },
  });
}

// ========== WBS ==========
export function useWbsElements(projectId?: string) {
  return useQuery({
    queryKey: ['wbs', projectId],
    queryFn: async () => {
      let q = supabase.from('wbs_elements').select('*, employee:employees(id, full_name)').order('sort_order').order('name');
      if (projectId) q = q.eq('project_id', projectId);
      const { data, error } = await q;
      if (error) throw error;
      return data as WbsElement[];
    },
  });
}

export function useCreateWbsElement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (el: Partial<WbsElement>) => {
      const { data, error } = await supabase.from('wbs_elements').insert(el).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wbs'] }),
  });
}

export function useUpdateWbsElement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<WbsElement> & { id: string }) => {
      const { error } = await supabase.from('wbs_elements').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wbs'] }),
  });
}

export function useDeleteWbsElement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('wbs_elements').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['wbs'] }),
  });
}

// ========== PROJECT FEEDBACK ==========
export function useProjectFeedback(projectId?: string) {
  return useQuery({
    queryKey: ['project_feedback', projectId],
    queryFn: async () => {
      let q = supabase.from('project_feedback').select('*, wbs_element:wbs_elements(id, name)').order('created_at', { ascending: false });
      if (projectId) q = q.eq('project_id', projectId);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as ProjectFeedback[];
    },
    enabled: !!projectId,
  });
}

export function useCreateProjectFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (fb: Partial<ProjectFeedback>) => {
      const { data, error } = await supabase.from('project_feedback').insert({ ...fb, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project_feedback'] }),
  });
}

export function useUpdateProjectFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ProjectFeedback> & { id: string }) => {
      const { error } = await supabase.from('project_feedback').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project_feedback'] }),
  });
}

// ========== DOCUMENT REQUESTS ==========
export function useDocumentRequests() {
  return useQuery({
    queryKey: ['document_requests'],
    queryFn: async () => {
      const { data, error } = await supabase.from('document_requests').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as DocumentRequest[];
    },
  });
}

// ========== PROFILES (admin: manage users) ==========
export function useProfiles() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('*').order('full_name');
      if (error) throw error;
      return data as Profile[];
    },
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Profile> & { id: string }) => {
      const { error } = await supabase.from('profiles').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['profiles'] }),
  });
}

// Needed for TypeScript â€” re-export for invoice items
type InvoiceItem = {
  description: string;
  quantity: number;
  unit: string;
  unit_price_ars: number;
  subtotal_ars: number;
  iva_rate: number;
};

// ========== NOTIFICATION CONTACTS ==========
export function useNotificationContacts() {
  return useQuery({
    queryKey: ['notification_contacts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('notification_contacts').select('*').order('name');
      if (error) throw error;
      return data as NotificationContact[];
    },
  });
}

export function useCreateNotificationContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (contact: Partial<NotificationContact>) => {
      const { data, error } = await supabase.from('notification_contacts').insert({ ...contact, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification_contacts'] }),
  });
}

export function useUpdateNotificationContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<NotificationContact> & { id: string }) => {
      const { error } = await supabase.from('notification_contacts').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification_contacts'] }),
  });
}

export function useDeleteNotificationContact() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notification_contacts').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification_contacts'] }),
  });
}

// ========== NOTIFICATION REMINDERS ==========
export function useNotificationReminders() {
  return useQuery({
    queryKey: ['notification_reminders'],
    queryFn: async () => {
      const { data, error } = await supabase.from('notification_reminders').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as NotificationReminder[];
    },
  });
}

export function useCreateNotificationReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reminder: Partial<NotificationReminder>) => {
      const { data, error } = await supabase.from('notification_reminders').insert({ ...reminder, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification_reminders'] }),
  });
}

export function useUpdateNotificationReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<NotificationReminder> & { id: string }) => {
      const { error } = await supabase.from('notification_reminders').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification_reminders'] }),
  });
}

export function useDeleteNotificationReminder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('notification_reminders').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification_reminders'] }),
  });
}

// ========== NOTIFICATION LOG ==========
export function useNotificationLog() {
  return useQuery({
    queryKey: ['notification_log'],
    queryFn: async () => {
      const { data, error } = await supabase.from('notification_log').select('*').order('sent_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data as NotificationLog[];
    },
  });
}

export function useCreateNotificationLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (log: Partial<NotificationLog>) => {
      const { data, error } = await supabase.from('notification_log').insert({ ...log, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification_log'] }),
  });
}

// ========== BANK ACCOUNTS ==========
export function useBankAccounts() {
  return useQuery({
    queryKey: ['bank_accounts'],
    queryFn: async () => {
      const { data, error } = await supabase.from('bank_accounts').select('*').order('type');
      if (error) throw error;
      return data as BankAccount[];
    },
  });
}

export function useUpdateBankBalance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, current_balance }: { id: string; current_balance: number }) => {
      const { error } = await supabase.from('bank_accounts').update({ current_balance, last_updated: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bank_accounts'] }),
  });
}

// ========== CASH MOVEMENTS ==========
export function useCashMovements(month?: string) {
  return useQuery({
    queryKey: ['cash_movements', month],
    queryFn: async () => {
      let q = supabase.from('cash_movements').select('*, bank_account:bank_accounts(id, name, type)').order('movement_date', { ascending: false });
      if (month) {
        q = q.gte('movement_date', `${month}-01`).lte('movement_date', `${month}-31`);
      }
      const { data, error } = await q.limit(100);
      if (error) throw error;
      return data as CashMovement[];
    },
  });
}

export function useCreateCashMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mov: Partial<CashMovement>) => {
      const { data, error } = await supabase.from('cash_movements').insert({ ...mov, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['cash_movements'] });
      qc.invalidateQueries({ queryKey: ['bank_accounts'] });
    },
  });
}

// ========== MONTHLY SNAPSHOTS ==========
export function useMonthlySnapshots() {
  return useQuery({
    queryKey: ['monthly_snapshots'],
    queryFn: async () => {
      const { data, error } = await supabase.from('monthly_snapshots').select('*').order('month');
      if (error) throw error;
      return data as MonthlySnapshot[];
    },
  });
}

export function useUpsertMonthlySnapshot() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (snap: Partial<MonthlySnapshot> & { month: string }) => {
      const { data: exist } = await supabase.from('monthly_snapshots').select('id').eq('month', snap.month).maybeSingle();
      const payload = { ...snap, tenant_id: ECAR_TENANT_ID };
      if (exist?.id) {
        const { data, error } = await supabase.from('monthly_snapshots').update(payload).eq('id', exist.id).select().single();
        if (error) throw error;
        return data;
      } else {
        const { data, error } = await supabase.from('monthly_snapshots').insert(payload).select().single();
        if (error) throw error;
        return data;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['monthly_snapshots'] });
    },
  });
}

// ========== PROJECT CERTIFICATES ==========
export function useProjectCertificates(projectId?: string) {
  return useQuery({
    queryKey: ['project_certificates', projectId],
    queryFn: async () => {
      let q = supabase.from('project_certificates').select('*, project:projects(id, name)').order('certificate_number');
      if (projectId) q = q.eq('project_id', projectId);
      const { data, error } = await q;
      if (error) throw error;
      return data as ProjectCertificate[];
    },
  });
}

export function useCreateProjectCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cert: Partial<ProjectCertificate>) => {
      const { data, error } = await supabase.from('project_certificates').insert({ ...cert, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project_certificates'] }),
  });
}

export function useUpdateProjectCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ProjectCertificate> & { id: string }) => {
      const { error } = await supabase.from('project_certificates').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project_certificates'] }),
  });
}

export function useDeleteProjectCertificate() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('project_certificates').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['project_certificates'] }),
  });
}

// ========== PAYMENT RECORDS ==========
export function usePaymentRecords() {
  return useQuery({
    queryKey: ['payment_records'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_records')
        .select('*')
        .order('payment_date', { ascending: false });
      if (error) throw error;
      return data as PaymentRecord[];
    },
  });
}

// ========== WAREHOUSE SHELVES ==========
export function useWarehouseShelves() {
  return useQuery({
    queryKey: ['warehouse_shelves'],
    queryFn: async () => {
      const { data, error } = await supabase.from('warehouse_shelves').select('*').order('code');
      if (error) throw error;
      return data as WarehouseShelf[];
    },
  });
}

export function useCreateWarehouseShelf() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (shelf: Partial<WarehouseShelf>) => {
      const { data, error } = await supabase.from('warehouse_shelves').insert({ ...shelf, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['warehouse_shelves'] }),
  });
}

export function useUpdateWarehouseShelf() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<WarehouseShelf> & { id: string }) => {
      const { error } = await supabase.from('warehouse_shelves').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['warehouse_shelves'] }),
  });
}

export function useDeleteWarehouseShelf() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('warehouse_shelves').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['warehouse_shelves'] }),
  });
}

// ========== DEPOSITS ==========

export function useInventoryDeposits() {
  return useQuery({
    queryKey: ['inventory_deposits'],
    queryFn: async () => {
      const { data, error } = await supabase.from('inventory_deposits').select('*').order('name');
      if (error) throw error;
      return data as InventoryDeposit[];
    },
  });
}

export function useCreateDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (deposit: Partial<InventoryDeposit>) => {
      const { data, error } = await supabase
        .from('inventory_deposits')
        .insert([{ ...deposit, tenant_id: ECAR_TENANT_ID }])
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory_deposits'] }),
  });
}

export function useUpdateDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, oldName, ...updates }: Partial<InventoryDeposit> & { id: string; oldName?: string }) => {
      let previousName = oldName;
      if (!previousName && updates.name) {
        const { data: current } = await supabase.from('inventory_deposits').select('name').eq('id', id).single();
        previousName = current?.name;
      }

      const { data, error } = await supabase.from('inventory_deposits').update(updates).eq('id', id).select().single();
      if (error) throw error;

      if (updates.name && previousName && updates.name.trim().toUpperCase() !== previousName.trim().toUpperCase()) {
        await supabase
          .from('inventory_items')
          .update({ deposit: updates.name.trim() })
          .ilike('deposit', previousName.trim());
      }

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory_deposits'] });
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
    },
  });
}

export function useDeleteDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('inventory_deposits').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory_deposits'] });
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
    },
  });
}

// ========== INVENTORY CATEGORIES ==========

export function useInventoryCategories() {
  return useQuery({
    queryKey: ['inventory_categories'],
    queryFn: async () => {
      const { data, error } = await supabase.from('inventory_categories').select('*').order('name');
      if (error) throw error;
      return data as InventoryCategory[];
    },
  });
}

export function useCreateInventoryCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cat: Partial<InventoryCategory>) => {
      const { data, error } = await supabase
        .from('inventory_categories')
        .insert([{
          ...cat,
          tenant_id: ECAR_TENANT_ID,
          slug: cat.slug || cat.name?.toLowerCase().trim().replace(/\s+/g, '-'),
          icon: cat.icon || '📦'
        }])
        .select()
        .single();
      if (error) throw error;
      return data as InventoryCategory;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory_categories'] }),
  });
}

export function useUpdateInventoryCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<InventoryCategory> & { id: string }) => {
      const { data, error } = await supabase.from('inventory_categories').update(updates).eq('id', id).select().single();
      if (error) throw error;
      return data as InventoryCategory;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory_categories'] }),
  });
}

export function useDeleteInventoryCategory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('inventory_categories').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory_categories'] }),
  });
}

// ========== SYSTEM SETTINGS ==========
export function useSystemSettings() {
  return useQuery({
    queryKey: ['system_settings'],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_settings').select('*').order('key');
      if (error) throw error;
      return data as SystemSetting[];
    },
  });
}

export function useSystemSetting(key: string) {
  return useQuery({
    queryKey: ['system_settings', key],
    queryFn: async () => {
      const { data, error } = await supabase.from('system_settings').select('*').eq('key', key).maybeSingle();
      if (error) throw error;
      return data as SystemSetting | null;
    },
  });
}

export function useUpsertSystemSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, value, description }: { key: string; value: string; description?: string }) => {
      const { data, error } = await supabase.from('system_settings').upsert({ tenant_id: ECAR_TENANT_ID, key, value, description: description || null, updated_at: new Date().toISOString() }, { onConflict: 'tenant_id,key' }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['system_settings'] }),
  });
}

export function useCreatePaymentRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (record: Partial<PaymentRecord>) => {
      const { data, error } = await supabase
        .from('payment_records')
        .insert({ ...record, tenant_id: ECAR_TENANT_ID })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payment_records'] }),
  });
}

// ========== INVENTORY ==========
export function useInventoryItems() {
  return useQuery({
    queryKey: ['inventory_items'],
    queryFn: async () => {
      const { data, error } = await supabase.from('inventory_items').select('*, shelf:warehouse_shelves(id, code, name, color, shelf_type)').order('category').order('name');
      if (error) throw error;
      return data as InventoryItem[];
    },
  });
}

export function useCreateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item: Partial<InventoryItem>) => {
      const { data, error } = await supabase.from('inventory_items').insert({ ...item, tenant_id: ECAR_TENANT_ID }).select();
      if (error) throw error;
      return data?.[0] || data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory_items'] }),
  });
}

export function useUpdateInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<InventoryItem> & { id: string }) => {
      const { error } = await supabase.from('inventory_items').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory_items'] }),
  });
}

export function useDeleteInventoryItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('inventory_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inventory_items'] }),
  });
}

export function useDeleteAllInventory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      await supabase.from('inventory_movements').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('tool_assignments').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      const { error: itemsErr } = await supabase.from('inventory_items').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      if (itemsErr) throw itemsErr;
      const { error: shelvesErr } = await supabase.from('warehouse_shelves').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      if (shelvesErr) throw shelvesErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
      qc.invalidateQueries({ queryKey: ['warehouse_shelves'] });
      qc.invalidateQueries({ queryKey: ['tool_assignments'] });
      qc.invalidateQueries({ queryKey: ['inventory_movements'] });
    },
  });
}

export function useInventoryMovements(itemId?: string, limitCount = 50) {
  return useQuery({
    queryKey: ['inventory_movements', itemId, limitCount],
    queryFn: async () => {
      let q = supabase.from('inventory_movements').select('*, item:inventory_items(id, name, unit), project:projects(id, name)').order('created_at', { ascending: false });
      if (itemId) q = q.eq('item_id', itemId);
      const { data, error } = await q.limit(limitCount);
      if (error) throw error;
      return data as InventoryMovement[];
    },
  });
}

export interface MovementColumnFilters {
  projectId?: string;
  movementType?: string;
  search?: string;
  matchingItemIds?: string[];
  dateFrom?: string;
  dateTo?: string;
  itemFilterActive?: boolean;
  itemFilterIds?: string[];
  minQty?: string;
  maxQty?: string;
  recipientFilter?: string;
  createdByFilter?: string;
  notesFilter?: string;
  sortBy?: 'created_at' | 'quantity';
  sortDir?: 'asc' | 'desc';
}

export interface PaginatedMovementsFilter extends MovementColumnFilters {
  page: number;
  pageSize?: number;
  enabled?: boolean;
}

function applyMovementFiltersToQuery(baseQuery: any, opts: MovementColumnFilters): { query: any; emptyShortCircuit: boolean } {
  let q = baseQuery;

  if (opts.itemFilterActive) {
    if (!opts.itemFilterIds || opts.itemFilterIds.length === 0) {
      return { query: q, emptyShortCircuit: true };
    }
    q = q.in('item_id', opts.itemFilterIds.slice(0, 150));
  }

  if (opts.projectId) {
    if (opts.projectId === 'none') {
      q = q.is('project_id', null);
    } else {
      q = q.eq('project_id', opts.projectId);
    }
  }
  if (opts.movementType) {
    q = q.eq('movement_type', opts.movementType);
  }
  if (opts.dateFrom) {
    q = q.gte('created_at', `${opts.dateFrom}T00:00:00`);
  }
  if (opts.dateTo) {
    q = q.lte('created_at', `${opts.dateTo}T23:59:59.999`);
  }
  if (opts.minQty !== undefined && opts.minQty !== '' && !isNaN(Number(opts.minQty))) {
    q = q.gte('quantity', Number(opts.minQty));
  }
  if (opts.maxQty !== undefined && opts.maxQty !== '' && !isNaN(Number(opts.maxQty))) {
    q = q.lte('quantity', Number(opts.maxQty));
  }
  if (opts.recipientFilter && opts.recipientFilter.trim()) {
    q = q.ilike('delivered_to_text', `%${opts.recipientFilter.trim()}%`);
  }
  if (opts.createdByFilter && opts.createdByFilter.trim()) {
    q = q.ilike('created_by', `%${opts.createdByFilter.trim()}%`);
  }
  if (opts.notesFilter && opts.notesFilter.trim()) {
    q = q.ilike('notes', `%${opts.notesFilter.trim()}%`);
  }

  const rawSearch = (opts.search || '').trim();
  if (rawSearch) {
    const clean = rawSearch.replace(/[,()]/g, ' ').trim();
    const orParts = [
      `created_by.ilike.%${clean}%`,
      `delivered_to_text.ilike.%${clean}%`,
      `notes.ilike.%${clean}%`,
    ];
    if (opts.matchingItemIds && opts.matchingItemIds.length > 0) {
      orParts.push(`item_id.in.(${opts.matchingItemIds.slice(0, 80).join(',')})`);
    }
    q = q.or(orParts.join(','));
  }
  return { query: q, emptyShortCircuit: false };
}

export function useMovementAuthors(enabled = true) {
  return useQuery({
    queryKey: ['inventory_movements', 'authors'],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_movements')
        .select('created_by')
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) throw error;
      const set = new Set<string>();
      (data || []).forEach((r: any) => {
        if (r.created_by && String(r.created_by).trim()) {
          set.add(String(r.created_by).trim());
        }
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b));
    },
  });
}

export function usePaginatedInventoryMovements(params: PaginatedMovementsFilter) {
  const pageSize = params.pageSize ?? 50;
  const page = Math.max(1, params.page);
  const sortBy = params.sortBy || 'created_at';
  const ascending = params.sortDir === 'asc';

  return useQuery({
    queryKey: [
      'inventory_movements',
      'paginated',
      page,
      pageSize,
      params.projectId || '',
      params.movementType || '',
      params.search || '',
      (params.matchingItemIds || []).slice(0, 20).join(','),
      params.dateFrom || '',
      params.dateTo || '',
      Boolean(params.itemFilterActive),
      (params.itemFilterIds || []).slice(0, 30).join(','),
      params.minQty || '',
      params.maxQty || '',
      params.recipientFilter || '',
      params.createdByFilter || '',
      params.notesFilter || '',
      sortBy,
      ascending ? 'asc' : 'desc',
    ],
    enabled: params.enabled !== false,
    placeholderData: prev => prev,
    queryFn: async () => {
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;
      const base = supabase
        .from('inventory_movements')
        .select('*, item:inventory_items(id, name, unit), project:projects(id, name)', { count: 'exact' });
      const { query: q, emptyShortCircuit } = applyMovementFiltersToQuery(base, params);
      if (emptyShortCircuit) {
        return { rows: [] as InventoryMovement[], totalCount: 0 };
      }
      const { data, error, count } = await q.order(sortBy, { ascending }).range(from, to);
      if (error) throw error;
      return {
        rows: (data || []) as InventoryMovement[],
        totalCount: count ?? 0,
      };
    },
  });
}

export async function fetchAllInventoryMovementsForExport(opts: MovementColumnFilters): Promise<InventoryMovement[]> {
  const batchSize = 1000;
  let offset = 0;
  const all: InventoryMovement[] = [];
  const sortBy = opts.sortBy || 'created_at';
  const ascending = opts.sortDir === 'asc';

  while (true) {
    const base = supabase
      .from('inventory_movements')
      .select('*, item:inventory_items(id, name, unit), project:projects(id, name)');
    const { query: q, emptyShortCircuit } = applyMovementFiltersToQuery(base, opts);
    if (emptyShortCircuit) return [];
    const { data, error } = await q
      .order(sortBy, { ascending })
      .range(offset, offset + batchSize - 1);
    if (error) throw error;
    const chunk = (data || []) as InventoryMovement[];
    all.push(...chunk);
    if (chunk.length < batchSize) break;
    offset += batchSize;
  }
  return all;
}

export function useCreateInventoryMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mov: Partial<InventoryMovement>) => {
      // 1. Automatic stock calculation and update in inventory_items
      if (mov.item_id && mov.quantity !== undefined && mov.quantity !== null) {
        const { data: inv } = await supabase
          .from('inventory_items')
          .select('current_stock')
          .eq('id', mov.item_id)
          .maybeSingle();

        if (inv) {
          const current = Number(inv.current_stock) || 0;
          const qty = Math.abs(Number(mov.quantity) || 0);
          let newStock = current;

          const type = (mov.movement_type || '').toLowerCase();
          if (type === 'out' || type === 'salida' || type === 'discharge') {
            newStock = Math.max(0, current - qty);
          } else if (type === 'in' || type === 'ingreso' || type === 'purchase') {
            newStock = current + qty;
          } else if (type === 'return' || type === 'devolucion') {
            newStock = current + qty;
          } else if (type === 'adjustment' || type === 'ajuste') {
            newStock = qty;
          }

          await supabase
            .from('inventory_items')
            .update({ current_stock: newStock })
            .eq('id', mov.item_id);
        }
      }

      // 2. Insert movement record into Kardex
      let author = mov.created_by;
      if (!author) {
        const { data: authData } = await supabase.auth.getUser();
        author = authData?.user?.user_metadata?.full_name || authData?.user?.email || 'Pañol Central';
      }

      const { data, error } = await supabase
        .from('inventory_movements')
        .insert({ ...mov, created_by: author, tenant_id: ECAR_TENANT_ID })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory_movements'] });
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
      qc.invalidateQueries({ queryKey: ['project_inventory_movements'] });
    },
  });
}

export interface TransferStockParams {
  originItem: InventoryItem;
  quantity: number;
  targetDeposit: string;
  targetShelfId?: string | null;
  targetShelfCode?: string | null;
  targetShelfPosition?: string | null;
  targetShelfName?: string | null;
  notes?: string;
  userName?: string;
}

const normalizeShelfPos = (shelfCode?: string | null, rawPos?: string | null): string | null => {
  if (!rawPos || !rawPos.trim()) return null;
  let clean = rawPos.trim().toUpperCase();
  clean = clean.replace(/^N(\d+)[-_\s]*C?(\d+)$/i, '$1-$2');
  const code = (shelfCode || '').trim().toUpperCase();
  if (code) {
    if (clean.startsWith(`${code}-`)) return clean;
    return `${code}-${clean}`;
  }
  return clean;
};

export function useTransferInventoryStock() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      originItem,
      quantity,
      targetDeposit,
      targetShelfId,
      targetShelfCode,
      targetShelfPosition,
      targetShelfName,
      notes,
      userName,
    }: TransferStockParams) => {
      const q = Math.abs(Number(quantity));
      if (!q || q <= 0) throw new Error('La cantidad a transferir debe ser mayor a 0');

      // 1. Fetch current origin item stock to ensure freshness
      const { data: freshOrigin, error: freshErr } = await supabase
        .from('inventory_items')
        .select('*')
        .eq('id', originItem.id)
        .single();
      if (freshErr || !freshOrigin) throw new Error('No se pudo encontrar el artículo de origen');

      const originCurrentStock = Number(freshOrigin.current_stock) || 0;
      if (q > originCurrentStock) {
        throw new Error(`Stock insuficiente: disponible ${originCurrentStock}, se intentó transferir ${q}`);
      }

      const normalizedTargetPos = normalizeShelfPos(targetShelfCode, targetShelfPosition);

      // 2. Look for exact destination item in targetDeposit (matching name, measure, shelf_id, and shelf_position)
      const { data: existingDestItems, error: destSearchErr } = await supabase
        .from('inventory_items')
        .select('*')
        .ilike('name', freshOrigin.name.trim())
        .eq('deposit', targetDeposit);
      if (destSearchErr) throw destSearchErr;

      const originMeasure = (freshOrigin.measure || '').trim().toUpperCase();
      const targetShelfIdNorm = targetShelfId || null;
      const targetPosNorm = (normalizedTargetPos || '').trim().toUpperCase();

      const destItem = existingDestItems?.find(di => {
        if (di.id === freshOrigin.id) return false;
        const diMeasure = (di.measure || '').trim().toUpperCase();
        if (diMeasure !== originMeasure) return false;
        const diShelfId = di.shelf_id || null;
        if (diShelfId !== targetShelfIdNorm) return false;
        const diPosNorm = (normalizeShelfPos(targetShelfCode, di.shelf_position) || '').trim().toUpperCase();
        return diPosNorm === targetPosNorm;
      });

      let destItemId = destItem?.id;

      if (destItem) {
        // 2A. Update destination item stock (+q)
        const destNewStock = (Number(destItem.current_stock) || 0) + q;
        const updatePayload: any = { current_stock: destNewStock };
        if (targetShelfIdNorm && !destItem.shelf_id) {
          updatePayload.shelf_id = targetShelfIdNorm;
        }
        if (normalizedTargetPos && destItem.shelf_position !== normalizedTargetPos) {
          updatePayload.shelf_position = normalizedTargetPos;
          updatePayload.location = `Ubicación ${normalizedTargetPos}`;
        }
        const { error: updDestErr } = await supabase
          .from('inventory_items')
          .update(updatePayload)
          .eq('id', destItem.id);
        if (updDestErr) throw updDestErr;
      } else {
        // 2B. Create destination item clone in the new location with current_stock = q
        const newDestPayload = {
          name: freshOrigin.name,
          category: freshOrigin.category,
          unit: freshOrigin.unit,
          unit_cost: freshOrigin.unit_cost,
          min_stock: freshOrigin.min_stock || 0,
          ideal_stock: freshOrigin.ideal_stock || 0,
          is_tool: freshOrigin.is_tool || false,
          barcode: freshOrigin.barcode || null,
          item_code: freshOrigin.item_code || null,
          measure: freshOrigin.measure || null,
          rubro: freshOrigin.rubro || null,
          deposit: targetDeposit,
          shelf_id: targetShelfIdNorm,
          shelf_position: normalizedTargetPos,
          location: normalizedTargetPos
            ? `Ubicación ${normalizedTargetPos}`
            : targetShelfName
              ? `Estantería ${targetShelfName}`
              : targetDeposit,
          current_stock: q,
          tenant_id: ECAR_TENANT_ID,
        };
        const { data: createdDest, error: createDestErr } = await supabase
          .from('inventory_items')
          .insert([newDestPayload])
          .select()
          .single();
        if (createDestErr) throw createDestErr;
        destItemId = createdDest.id;
      }

      // 3. Deduct stock from origin item
      const originNewStock = Math.max(0, originCurrentStock - q);
      const { error: updOriginErr } = await supabase
        .from('inventory_items')
        .update({ current_stock: originNewStock })
        .eq('id', freshOrigin.id);
      if (updOriginErr) throw updOriginErr;

      let finalUserName = userName;
      if (!finalUserName || finalUserName === 'Web') {
        const { data: authData } = await supabase.auth.getUser();
        finalUserName = authData?.user?.user_metadata?.full_name || authData?.user?.email || 'Pañol Central';
      }

      const destLocationLabel = normalizedTargetPos || targetShelfName || '';
      const originLocationLabel = freshOrigin.shelf_position || originItem.shelf?.code || '';

      // 4. Kardex egress movement for Origin
      const originNotes = `Transferencia hacia ${targetDeposit}${destLocationLabel ? ` (${destLocationLabel})` : ''}${notes ? ` - ${notes}` : ''}`;
      const { error: movOutErr } = await supabase.from('inventory_movements').insert({
        tenant_id: ECAR_TENANT_ID,
        item_id: freshOrigin.id,
        movement_type: 'out',
        quantity: q,
        notes: originNotes,
        created_by: finalUserName,
      });
      if (movOutErr) console.error('Error creating origin movement:', movOutErr);

      // 5. Kardex ingress movement for Destination
      if (destItemId) {
        const destNotes = `Transferencia recibida desde ${freshOrigin.deposit || 'Origen'}${originLocationLabel ? ` (${originLocationLabel})` : ''}${notes ? ` - ${notes}` : ''}`;
        const { error: movInErr } = await supabase.from('inventory_movements').insert({
          tenant_id: ECAR_TENANT_ID,
          item_id: destItemId,
          movement_type: 'in',
          quantity: q,
          notes: destNotes,
          created_by: finalUserName,
        });
        if (movInErr) console.error('Error creating dest movement:', movInErr);
      }

      return { destItemId, originNewStock, quantity: q };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
      qc.invalidateQueries({ queryKey: ['inventory_movements'] });
      qc.invalidateQueries({ queryKey: ['project_inventory_movements'] });
    },
  });
}


export function useDeleteInventoryMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ movementId, itemId, movementType, quantity, notes }: {
      movementId: string;
      itemId: string;
      movementType: string;
      quantity: number;
      notes?: string | null;
    }) => {
      // 1. Revert stock in inventory_items
      const { data: inv } = await supabase
        .from('inventory_items')
        .select('current_stock')
        .eq('id', itemId)
        .maybeSingle();

      if (inv) {
        const current = Number(inv.current_stock) || 0;
        const qty = Math.abs(Number(quantity) || 0);
        let newStock = current;

        const type = (movementType || '').toLowerCase();
        if (type === 'in' || type === 'ingreso' || type === 'purchase' || type === 'return') {
          // Annulling an addition subtracts quantity
          newStock = Math.max(0, current - qty);
        } else if (type === 'out' || type === 'salida' || type === 'discharge') {
          // Annulling a deduction adds quantity back
          newStock = current + qty;
        }

        await supabase
          .from('inventory_items')
          .update({ current_stock: newStock })
          .eq('id', itemId);
      }

      // 2. Mark movement as ANULADO in notes so it renders transparently for audit
      const cleanNotes = (notes || '').replace(/^\[ANULADO\]\s*/i, '');
      const annulNote = `[ANULADO] ${cleanNotes}`.trim();

      const { error } = await supabase
        .from('inventory_movements')
        .update({ notes: annulNote })
        .eq('id', movementId);

      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['inventory_movements'] });
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
      qc.invalidateQueries({ queryKey: ['project_inventory_movements'] });
    },
  });
}

export function useToolAssignments() {
  return useQuery({
    queryKey: ['tool_assignments'],
    queryFn: async () => {
      const { data, error } = await supabase.from('tool_assignments').select('*, item:inventory_items(id, name), employee:employees(id, full_name), project:projects(id, name)').order('assigned_date', { ascending: false });
      if (error) throw error;
      return data as ToolAssignment[];
    },
  });
}

export function useCreateToolAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: Partial<ToolAssignment>) => {
      const { data, error } = await supabase.from('tool_assignments').insert({ ...a, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tool_assignments'] });
      qc.invalidateQueries({ queryKey: ['project_tool_assignments'] });
    },
  });
}

export function useUpdateToolAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ToolAssignment> & { id: string }) => {
      const { error } = await supabase.from('tool_assignments').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tool_assignments'] });
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
      qc.invalidateQueries({ queryKey: ['project_tool_assignments'] });
    },
  });
}

// ========== PURCHASE REQUESTS ==========
export function usePurchaseRequests(enabled = true) {
  return useQuery({
    queryKey: ['purchase_requests'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from('purchase_requests').select('*, project:projects(id, name), items:purchase_request_items(*)').order('created_at', { ascending: false });
      if (error) throw error;
      return data as PurchaseRequest[];
    },
  });
}

export function useCreatePurchaseRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ items, ...req }: Omit<Partial<PurchaseRequest>, 'items'> & { items: Partial<PurchaseRequestItem>[] }) => {
      const { data: request, error } = await supabase.from('purchase_requests').insert({ ...req, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      if (items.length > 0) {
        const { error: itemsError } = await supabase.from('purchase_request_items').insert(items.map(i => ({ ...i, request_id: request.id })));
        if (itemsError) throw itemsError;
      }
      return request;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['project_purchase_requests'] });
    },
  });
}

export function useUpdatePurchaseRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<PurchaseRequest> & { id: string }) => {
      const { error } = await supabase.from('purchase_requests').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['project_purchase_requests'] });
    },
  });
}

export function useDeletePurchaseRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('purchase_requests').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['project_purchase_requests'] });
    },
  });
}

export function useUpdatePurchaseRequestItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (items: { id: string; estimated_unit_cost?: number; quantity_sent?: number | null; quantity_received?: number | null; dispatch_notes?: string | null; reception_notes?: string | null; budget_item_id?: string | null }[]) => {
      for (const item of items) {
        const updates: any = {};
        if (item.estimated_unit_cost !== undefined) updates.estimated_unit_cost = item.estimated_unit_cost;
        if (item.quantity_sent !== undefined) updates.quantity_sent = item.quantity_sent;
        if (item.quantity_received !== undefined) updates.quantity_received = item.quantity_received;
        if (item.dispatch_notes !== undefined) updates.dispatch_notes = item.dispatch_notes;
        if (item.reception_notes !== undefined) updates.reception_notes = item.reception_notes;

        const { error } = await supabase.from('purchase_request_items').update(updates).eq('id', item.id);
        if (error) throw error;

        if (item.budget_item_id && item.estimated_unit_cost !== undefined) {
          const { error: budgetError } = await supabase.from('budget_items').update({ unit_price_ars: item.estimated_unit_cost, quote_status: 'received' }).eq('id', item.budget_item_id);
          if (budgetError) throw budgetError;
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['project_purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['budget_items'] });
    },
  });
}

export function useDispatchPurchaseRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      requestId,
      dispatchedBy,
      items
    }: {
      requestId: string;
      dispatchedBy: string;
      items: { id: string; quantity_sent: number; dispatch_notes?: string }[];
    }) => {
      // 1. Fetch purchase_requests to get project_id
      const { data: reqData } = await supabase
        .from('purchase_requests')
        .select('project_id, project:projects(name)')
        .eq('id', requestId)
        .maybeSingle();

      // 2. Fetch purchase_request_items to inspect inventory_item_id
      const { data: reqItems } = await supabase
        .from('purchase_request_items')
        .select('id, inventory_item_id, description, quantity')
        .eq('request_id', requestId);

      const itemsMap = new Map((reqItems || []).map(i => [i.id, i]));

      // PREVENT RACE CONDITION: Check if already ordered
      const { data: currentReq } = await supabase.from('purchase_requests').select('status').eq('id', requestId).single();
      if (currentReq?.status === 'ordered' || currentReq?.status === 'received') {
        throw new Error('Esta solicitud ya ha sido despachada. Evitando duplicidad de stock.');
      }

      // 3. Update purchase_requests status to 'ordered' and set dispatch info
      const { error: reqErr } = await supabase
        .from('purchase_requests')
        .update({
          status: 'ordered',
          dispatched_at: new Date().toISOString(),
          dispatched_by: dispatchedBy
        })
        .eq('id', requestId);

      if (reqErr) throw reqErr;

      // 4. Update item quantities sent + Deduct inventory stock & record kardex movement
      for (const item of items) {
        const originalItem = itemsMap.get(item.id);

        const { error: itemErr } = await supabase
          .from('purchase_request_items')
          .update({
            quantity_sent: item.quantity_sent,
            dispatch_notes: item.dispatch_notes || null
          })
          .eq('id', item.id);

        if (itemErr) throw itemErr;

        // AUTOMATIC STOCK DEDUCTION & KARDEX MOVEMENT LOGGING
        let invId = originalItem?.inventory_item_id;
        if (!invId && originalItem?.description) {
          const { data: matched } = await supabase
            .from('inventory_items')
            .select('id')
            .ilike('name', originalItem.description.trim())
            .limit(1)
            .maybeSingle();
          if (matched) invId = matched.id;
        }

        if (item.quantity_sent > 0 && invId) {

          // a. Get current stock
          const { data: inv } = await supabase
            .from('inventory_items')
            .select('current_stock, name')
            .eq('id', invId)
            .maybeSingle();

          if (inv) {
            const currentStock = Number(inv.current_stock) || 0;
            const newStock = Math.max(0, currentStock - item.quantity_sent);

            // b. Update stock in inventory
            await supabase
              .from('inventory_items')
              .update({ current_stock: newStock })
              .eq('id', invId);

            // c. Log Kardex movement
            const projectName = (reqData as any)?.project?.name || 'Obra';
            const noteText = `Egreso por Despacho a ${projectName} (Pedido PED-${requestId.slice(0, 8).toUpperCase()}). ${item.dispatch_notes || ''}`.trim();

            await supabase.from('inventory_movements').insert({
              tenant_id: ECAR_TENANT_ID,
              item_id: invId,
              movement_type: 'out',
              quantity: item.quantity_sent,
              project_id: reqData?.project_id || null,
              notes: noteText,
              created_by: dispatchedBy
            });
          }
        }
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['project_purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['inventory_items'] });
      qc.invalidateQueries({ queryKey: ['inventory_movements'] });
    },
  });
}

export function useReceivePurchaseRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      requestId,
      receivedBy,
      items
    }: {
      requestId: string;
      receivedBy: string;
      items: { id: string; quantity_received: number; reception_notes?: string }[];
    }) => {
      // 1. Update purchase_requests status to 'received' and set reception info
      const { error: reqErr } = await supabase
        .from('purchase_requests')
        .update({
          status: 'received',
          received_at: new Date().toISOString(),
          received_by: receivedBy
        })
        .eq('id', requestId);

      if (reqErr) throw reqErr;

      // 2. Update item quantities received
      for (const item of items) {
        const { error: itemErr } = await supabase
          .from('purchase_request_items')
          .update({
            quantity_received: item.quantity_received,
            reception_notes: item.reception_notes || null
          })
          .eq('id', item.id);

        if (itemErr) throw itemErr;
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
      qc.invalidateQueries({ queryKey: ['project_purchase_requests'] });
    },
  });
}

// ========== PARTE DIARIO DE OBRA ==========
export function usePartesDiarios(obraId?: string) {
  return useQuery({
    queryKey: ['partes_diarios', obraId],
    queryFn: async () => {
      let q = supabase.from('parte_diario').select('*, obra:projects(id, name)').order('fecha', { ascending: false });
      if (obraId) q = q.eq('obra_id', obraId);
      const { data, error } = await q.limit(60);
      if (error) throw error;
      return data as ParteDiario[];
    },
  });
}

export function useCreateParteDiario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (parte: Partial<ParteDiario>) => {
      const { data, error } = await supabase.from('parte_diario').insert({ ...parte, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['partes_diarios'] }),
  });
}

export function useUpdateParteDiario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ParteDiario> & { id: string }) => {
      const { error } = await supabase.from('parte_diario').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['partes_diarios'] }),
  });
}

// ========== PARTE DIARIO: FOTOS ==========
export function useParteFotos(parteId?: string) {
  return useQuery({
    queryKey: ['parte_fotos', parteId],
    queryFn: async () => {
      const { data, error } = await supabase.from('parte_diario_fotos').select('*').eq('parte_id', parteId!).order('taken_at', { ascending: false });
      if (error) throw error;
      return data as ParteDiarioFoto[];
    },
    enabled: !!parteId,
  });
}

export function useCreateParteFoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (foto: Partial<ParteDiarioFoto>) => {
      const { data, error } = await supabase.from('parte_diario_fotos').insert(foto).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_fotos'] }),
  });
}

export function useDeleteParteFoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('parte_diario_fotos').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_fotos'] }),
  });
}

// ========== PARTE DIARIO: SOLICITUDES DE MATERIALES ==========
export function useParteSolicitudes(parteId?: string) {
  return useQuery({
    queryKey: ['parte_solicitudes', parteId],
    queryFn: async () => {
      const { data, error } = await supabase.from('parte_diario_solicitudes').select('*, item:inventory_items(id, name, unit, category)').eq('parte_id', parteId!).order('created_at', { ascending: false });
      if (error) throw error;
      return data as ParteDiarioSolicitud[];
    },
    enabled: !!parteId,
  });
}

export function useCreateParteSolicitud() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sol: Partial<ParteDiarioSolicitud>) => {
      const { data, error } = await supabase.from('parte_diario_solicitudes').insert({ ...sol, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_solicitudes'] }),
  });
}

export function useUpdateParteSolicitud() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ParteDiarioSolicitud> & { id: string }) => {
      const { error } = await supabase.from('parte_diario_solicitudes').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_solicitudes'] }),
  });
}

// ========== PARTE DIARIO: PERSONAL PRESENTE ==========
export function usePartePersonal(parteId?: string) {
  return useQuery({
    queryKey: ['parte_personal', parteId],
    queryFn: async () => {
      const { data, error } = await supabase.from('parte_diario_personal').select('*, employee:employees(id, full_name, dni)').eq('parte_id', parteId!).order('created_at');
      if (error) throw error;
      return data as ParteDiarioPersonal[];
    },
    enabled: !!parteId,
  });
}

export function useCreatePartePersonal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: Partial<ParteDiarioPersonal>) => {
      const { data, error } = await supabase.from('parte_diario_personal').insert(p).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_personal'] }),
  });
}

export function useDeletePartePersonal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('parte_diario_personal').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_personal'] }),
  });
}

// ========== PARTE DIARIO: EQUIPOS EN OBRA ==========
export function useParteEquipos(parteId?: string) {
  return useQuery({
    queryKey: ['parte_equipos', parteId],
    queryFn: async () => {
      const { data, error } = await supabase.from('parte_diario_equipos').select('*, vehicle:fuel_vehicles(id, code, description, vehicle_type)').eq('parte_id', parteId!).order('created_at');
      if (error) throw error;
      return data as ParteDiarioEquipo[];
    },
    enabled: !!parteId,
  });
}

export function useCreateParteEquipo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (e: Partial<ParteDiarioEquipo>) => {
      const { data, error } = await supabase.from('parte_diario_equipos').insert(e).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_equipos'] }),
  });
}

export function useDeleteParteEquipo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('parte_diario_equipos').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['parte_equipos'] }),
  });
}

// ========== SEGURIDAD E INCIDENTES ==========
export function useSeguridadIncidentes(obraId?: string) {
  return useQuery({
    queryKey: ['seguridad_incidentes', obraId],
    queryFn: async () => {
      let q = supabase.from('seguridad_incidentes').select('*, obra:projects(id, name)').order('fecha', { ascending: false });
      if (obraId) q = q.eq('obra_id', obraId);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as SeguridadIncidente[];
    },
  });
}

export function useCreateSeguridadIncidente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (inc: Partial<SeguridadIncidente>) => {
      const { data, error } = await supabase.from('seguridad_incidentes').insert({ ...inc, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seguridad_incidentes'] }),
  });
}

export function useUpdateSeguridadIncidente() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<SeguridadIncidente> & { id: string }) => {
      const { error } = await supabase.from('seguridad_incidentes').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seguridad_incidentes'] }),
  });
}

export function useSeguridadObservaciones(obraId?: string) {
  return useQuery({
    queryKey: ['seguridad_observaciones', obraId],
    queryFn: async () => {
      let q = supabase.from('seguridad_observaciones').select('*, obra:projects(id, name)').order('fecha', { ascending: false });
      if (obraId) q = q.eq('obra_id', obraId);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as SeguridadObservacion[];
    },
  });
}

export function useCreateSeguridadObservacion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (obs: Partial<SeguridadObservacion>) => {
      const { data, error } = await supabase.from('seguridad_observaciones').insert({ ...obs, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['seguridad_observaciones'] }),
  });
}

// ========== INSPECCIONES ==========
export function useInspecciones(obraId?: string) {
  return useQuery({
    queryKey: ['inspecciones', obraId],
    queryFn: async () => {
      let q = supabase.from('inspecciones').select('*, obra:projects(id, name)').order('fecha', { ascending: false });
      if (obraId) q = q.eq('obra_id', obraId);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as Inspeccion[];
    },
  });
}

export function useCreateInspeccion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (insp: Partial<Inspeccion>) => {
      const { data, error } = await supabase.from('inspecciones').insert({ ...insp, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inspecciones'] }),
  });
}

export function useUpdateInspeccion() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Inspeccion> & { id: string }) => {
      const { error } = await supabase.from('inspecciones').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['inspecciones'] }),
  });
}

// ========== PUNCH LIST ==========
export function usePunchList(obraId?: string) {
  return useQuery({
    queryKey: ['punch_list', obraId],
    queryFn: async () => {
      let q = supabase.from('punch_list').select('*, obra:projects(id, name)').order('created_at', { ascending: false });
      if (obraId) q = q.eq('obra_id', obraId);
      const { data, error } = await q.limit(100);
      if (error) throw error;
      return data as PunchListItem[];
    },
  });
}

export function useCreatePunchItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item: Partial<PunchListItem>) => {
      const { data, error } = await supabase.from('punch_list').insert({ ...item, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['punch_list'] }),
  });
}

export function useUpdatePunchItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<PunchListItem> & { id: string }) => {
      const { error } = await supabase.from('punch_list').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['punch_list'] }),
  });
}

// ========== CONSULTAS DE OBRA (RFI) ==========
export function useConsultasObra(obraId?: string) {
  return useQuery({
    queryKey: ['consultas_obra', obraId],
    queryFn: async () => {
      let q = supabase.from('consultas_obra').select('*, obra:projects(id, name)').order('created_at', { ascending: false });
      if (obraId) q = q.eq('obra_id', obraId);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as ConsultaObra[];
    },
  });
}

export function useCreateConsultaObra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (consulta: Partial<ConsultaObra>) => {
      const { data, error } = await supabase.from('consultas_obra').insert({ ...consulta, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['consultas_obra'] }),
  });
}

export function useUpdateConsultaObra() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ConsultaObra> & { id: string }) => {
      const { error } = await supabase.from('consultas_obra').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['consultas_obra'] }),
  });
}

// ========== GASTOS OPERATIVOS ==========
export function useCategoriaConfig() {
  return useQuery({
    queryKey: ['categoria_config'],
    queryFn: async () => {
      const { data, error } = await supabase.from('gastos_items').select('*').eq('descripcion', '__CONFIG_CATEGORIAS__').maybeSingle();
      if (error) throw error;
      if (data && data.aclaraciones) {
        try {
          return JSON.parse(data.aclaraciones);
        } catch (e) { return {}; }
      }
      return {};
    },
  });
}

export function useUpdateCategoriaConfig() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (newConfig: any) => {
      const { data: existing } = await supabase.from('gastos_items').select('id').eq('descripcion', '__CONFIG_CATEGORIAS__').maybeSingle();
      if (existing) {
        const { error } = await supabase.from('gastos_items').update({ aclaraciones: JSON.stringify(newConfig) }).eq('id', existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('gastos_items').insert({
          tenant_id: ECAR_TENANT_ID,
          categoria: 'varios',
          descripcion: '__CONFIG_CATEGORIAS__',
          aclaraciones: JSON.stringify(newConfig)
        });
        if (error) throw error;
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['categoria_config'] }),
  });
}

export function useGastosItems() {
  return useQuery({
    queryKey: ['gastos_items'],
    queryFn: async () => {
      const { data, error } = await supabase.from('gastos_items').select('*').eq('activo', true).neq('descripcion', '__CONFIG_CATEGORIAS__').order('categoria').order('orden');
      if (error) throw error;
      return data as GastoItem[];
    },
  });
}

export function useCreateGastoItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item: Partial<GastoItem>) => {
      const { error } = await supabase.from('gastos_items').insert({ ...item, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['gastos_items'] }),
  });
}

export function useUpdateGastoItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<GastoItem> & { id: string }) => {
      const { error } = await supabase.from('gastos_items').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['gastos_items'] }),
  });
}

export function useDeleteGastoItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('gastos_items').update({ activo: false }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gastos_items'] });
      qc.invalidateQueries({ queryKey: ['gastos_registros'] });
    },
  });
}

export function useGastosRegistros(periodo?: string) {
  return useQuery({
    queryKey: ['gastos_registros', periodo],
    queryFn: async () => {
      let q = supabase.from('gastos_registros').select('*, item:gastos_items(*)');
      if (periodo) q = q.eq('periodo', periodo);
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return data as GastoRegistro[];
    },
  });
}

export function useGastosRegistrosByItem(itemId?: string) {
  return useQuery({
    queryKey: ['gastos_registros_item', itemId],
    queryFn: async () => {
      if (!itemId) return [];
      const { data, error } = await supabase.from('gastos_registros').select('*').eq('item_id', itemId).order('periodo', { ascending: false });
      if (error) throw error;
      return data as GastoRegistro[];
    },
    enabled: !!itemId,
  });
}

export function useGastosRegistrosByRange(periodos: string[]) {
  return useQuery({
    queryKey: ['gastos_registros_range', periodos],
    queryFn: async () => {
      if (!periodos.length) return [];
      const { data, error } = await supabase.from('gastos_registros').select('*, item:gastos_items(*)').in('periodo', periodos).order('periodo');
      if (error) throw error;
      return data as GastoRegistro[];
    },
    enabled: periodos.length > 0,
  });
}

export function useUpsertGastoRegistro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (reg: { item_id: string; periodo: string; monto: number; pagado?: boolean; metodo_pago?: string; notas?: string }) => {
      const { error } = await supabase.from('gastos_registros').upsert(
        { ...reg, tenant_id: ECAR_TENANT_ID },
        { onConflict: 'item_id,periodo' }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['gastos_registros'] });
      qc.invalidateQueries({ queryKey: ['gastos_registros_range'] });
    },
  });
}

// ========== EMPLOYEE ABSENCES ==========
export function useEmployeeAbsences(employeeId?: string) {
  return useQuery({
    queryKey: ['employee_absences', employeeId],
    queryFn: async () => {
      let q = supabase.from('employee_absences').select('*, employee:employees(id, full_name)').order('start_date', { ascending: false });
      if (employeeId) q = q.eq('employee_id', employeeId);
      const { data, error } = await q.limit(100);
      if (error) throw error;
      return data as EmployeeAbsence[];
    },
    enabled: employeeId ? !!employeeId : true,
  });
}

export function useCreateEmployeeAbsence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (absence: Partial<EmployeeAbsence>) => {
      const { error } = await supabase.from('employee_absences').insert({ ...absence, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee_absences'] }),
  });
}

export function useUpdateEmployeeAbsence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<EmployeeAbsence> & { id: string }) => {
      const { error } = await supabase.from('employee_absences').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee_absences'] }),
  });
}

export function useDeleteEmployeeAbsence() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('employee_absences').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee_absences'] }),
  });
}

// ========== EMPLOYEE ADVANCES ==========
export function useEmployeeAdvances(employeeId?: string) {
  return useQuery({
    queryKey: ['employee_advances', employeeId],
    queryFn: async () => {
      let q = supabase.from('employee_advances').select('*, employee:employees(id, full_name)').order('advance_date', { ascending: false });
      if (employeeId) q = q.eq('employee_id', employeeId);
      const { data, error } = await q.limit(100);
      if (error) throw error;
      return data as EmployeeAdvance[];
    },
    enabled: employeeId ? !!employeeId : true,
  });
}

export function useCreateEmployeeAdvance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (advance: Partial<EmployeeAdvance>) => {
      const { error } = await supabase.from('employee_advances').insert({ ...advance, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee_advances'] }),
  });
}

export function useDeleteEmployeeAdvance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('employee_advances').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['employee_advances'] }),
  });
}

// ========== SALARY HISTORY ==========
export function useSalaryHistory(employeeId?: string) {
  return useQuery({
    queryKey: ['salary_history', employeeId],
    queryFn: async () => {
      let q = supabase.from('salary_history').select('*, category:union_categories(id, name)').order('effective_from', { ascending: false });
      if (employeeId) q = q.eq('employee_id', employeeId);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as SalaryHistoryEntry[];
    },
    enabled: employeeId ? !!employeeId : true,
  });
}

export function useCreateSalaryHistoryEntry() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entry: Partial<SalaryHistoryEntry>) => {
      const { error } = await supabase.from('salary_history').insert({ ...entry, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['salary_history'] }),
  });
}

// ========== DAILY TASKS ==========
export function useDailyTasks(date?: string) {
  return useQuery({
    queryKey: ['daily_tasks', date],
    queryFn: async () => {
      let q = supabase.from('daily_tasks').select('*').order('created_at', { ascending: false });
      if (date) q = q.eq('due_date', date);
      const { data, error } = await q.limit(50);
      if (error) throw error;
      return data as DailyTask[];
    },
  });
}

export function useCreateDailyTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (task: Partial<DailyTask>) => {
      const { error } = await supabase.from('daily_tasks').insert({ ...task, tenant_id: ECAR_TENANT_ID });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['daily_tasks'] }),
  });
}

export function useUpdateDailyTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<DailyTask> & { id: string }) => {
      const { error } = await supabase.from('daily_tasks').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['daily_tasks'] }),
  });
}

export function useDeleteDailyTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('daily_tasks').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['daily_tasks'] }),
  });
}

// ========== PRESUPUESTOS DE OBRA ==========
export function useBudgets() {
  return useQuery({
    queryKey: ['budgets'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budgets')
        .select('*, project:projects(id, name), opportunity:opportunities(id, client_name, description)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Budget[];
    },
  });
}

export function useOpportunityBudgets(opportunityId?: string) {
  return useQuery({
    queryKey: ['budgets', 'opportunity', opportunityId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budgets')
        .select('*, project:projects(id, name), opportunity:opportunities(id, client_name, description)')
        .eq('opportunity_id', opportunityId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Budget[];
    },
    enabled: !!opportunityId,
  });
}

export function useCreateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (budget: Partial<Budget>) => {
      const { data, error } = await supabase.from('budgets').insert({ ...budget, tenant_id: ECAR_TENANT_ID, created_by: budget.created_by || 'Colaborador' }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  });
}

export function useUpdateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Budget> & { id: string }) => {
      const { error } = await supabase.from('budgets').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budgets'] }),
  });
}

export function useBudgetSections(budgetId?: string) {
  return useQuery({
    queryKey: ['budget_sections', budgetId],
    queryFn: async () => {
      let q = supabase.from('budget_sections').select('*').order('sort_order');
      if (budgetId) q = q.eq('budget_id', budgetId);
      const { data, error } = await q;
      if (error) throw error;
      return data as BudgetSection[];
    },
    enabled: !!budgetId,
  });
}

export function useCreateBudgetSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (section: Partial<BudgetSection>) => {
      const { data, error } = await supabase.from('budget_sections').insert(section).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_sections'] }),
  });
}

export function useBudgetItems(budgetId?: string) {
  return useQuery({
    queryKey: ['budget_items', budgetId],
    queryFn: async () => {
      let q = supabase.from('budget_items').select('*, section:budget_sections(id, ordinal, name)').order('sort_order');
      if (budgetId) q = q.eq('budget_id', budgetId);
      const { data, error } = await q;
      if (error) throw error;
      return data as BudgetItem[];
    },
    enabled: !!budgetId,
  });
}

export function useCreateBudgetItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (item: Partial<BudgetItem>) => {
      const { data, error } = await supabase.from('budget_items').insert(item).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budget_items'] });
      qc.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useDeleteBudgetItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('budget_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budget_items'] });
      qc.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useBudgetResources() {
  return useQuery({
    queryKey: ['budget_resources'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_resources')
        .select('*')
        .eq('is_active', true)
        .order('resource_type')
        .order('name');
      if (error) throw error;
      return data as BudgetResource[];
    },
  });
}

export function useCreateBudgetResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (resource: Partial<BudgetResource>) => {
      const { data, error } = await supabase.from('budget_resources').insert({ ...resource, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_resources'] }),
  });
}

export function useUpdateBudgetItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BudgetItem> & { id: string }) => {
      const { error } = await supabase.from('budget_items').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budget_items'] });
      qc.invalidateQueries({ queryKey: ['budgets'] });
    },
  });
}

export function useUpdateBudgetSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BudgetSection> & { id: string }) => {
      const { error } = await supabase.from('budget_sections').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_sections'] }),
  });
}

export function useDeleteBudgetSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // First reassign items in this section to no section
      await supabase.from('budget_items').update({ section_id: null }).eq('section_id', id);
      const { error } = await supabase.from('budget_sections').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budget_sections'] });
      qc.invalidateQueries({ queryKey: ['budget_items'] });
    },
  });
}

export function useDuplicateBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sourceBudgetId: string) => {
      // 1. Fetch source budget
      const { data: source, error: e1 } = await supabase.from('budgets').select('*').eq('id', sourceBudgetId).single();
      if (e1 || !source) throw e1 || new Error('Budget not found');

      // 2. Count existing versions with same name or parent chain
      const { count } = await supabase.from('budgets').select('id', { count: 'exact', head: true })
        .or(`id.eq.${sourceBudgetId},parent_version_id.eq.${sourceBudgetId},parent_version_id.eq.${source.parent_version_id || sourceBudgetId}`);
      const nextVersion = (count || source.version) + 1;

      // 3. Create new budget
      const { id: _id, created_at: _ca, updated_at: _ua, ...rest } = source;
      const { data: newBudget, error: e2 } = await supabase.from('budgets').insert({
        ...rest,
        version: nextVersion,
        status: 'draft',
        parent_version_id: sourceBudgetId,
        approved_by: null,
        approved_at: null,
      }).select().single();
      if (e2 || !newBudget) throw e2 || new Error('Failed to create budget');

      // 4. Duplicate sections
      const { data: srcSections } = await supabase.from('budget_sections').select('*').eq('budget_id', sourceBudgetId).order('sort_order');
      const sectionMap: Record<string, string> = {};
      if (srcSections) {
        for (const sec of srcSections) {
          const { id: _sid, created_at: _sca, budget_id: _sbid, ...secRest } = sec;
          const { data: newSec } = await supabase.from('budget_sections').insert({ ...secRest, budget_id: newBudget.id }).select().single();
          if (newSec) sectionMap[sec.id] = newSec.id;
        }
      }

      // 5. Duplicate items
      const { data: srcItems } = await supabase.from('budget_items').select('*').eq('budget_id', sourceBudgetId).order('sort_order');
      if (srcItems) {
        for (const item of srcItems) {
          const { id: _iid, created_at: _ica, budget_id: _ibid, ...itemRest } = item;
          await supabase.from('budget_items').insert({
            ...itemRest,
            budget_id: newBudget.id,
            section_id: item.section_id ? (sectionMap[item.section_id] || null) : null,
          });
        }
      }

      return newBudget;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['budget_sections'] });
      qc.invalidateQueries({ queryKey: ['budget_items'] });
    },
  });
}

export function useUpdateBudgetResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<BudgetResource> & { id: string }) => {
      const { error } = await supabase.from('budget_resources').update({ ...updates, last_price_update: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_resources'] }),
  });
}

export function useDeleteBudgetResource() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('budget_resources').update({ is_active: false }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_resources'] }),
  });
}

// ========== BUDGET FILES ==========
export function useBudgetFiles(budgetId?: string) {
  return useQuery({
    queryKey: ['budget_files', budgetId],
    queryFn: async () => {
      let q = supabase.from('budget_files').select('*').order('created_at', { ascending: false });
      if (budgetId) q = q.eq('budget_id', budgetId);
      const { data, error } = await q;
      if (error) throw error;
      return data as BudgetFile[];
    },
    enabled: !!budgetId,
  });
}

export function useUploadBudgetFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ budgetId, file, title, category }: { budgetId: string; file: File; title: string; category?: string }) => {
      // 1. Upload file to Storage (project-files)
      const filePath = `budgets/${budgetId}/${Date.now()}_${file.name.replace(/\s+/g, '_')}`;
      const { error: uploadError } = await supabase.storage.from('project-files').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) throw uploadError;

      // 2. Get signed/public URL (depends on if bucket is public, we assume signed if private)
      const { data: signedData, error: signedError } = await supabase.storage.from('project-files').createSignedUrl(filePath, 31536000); // 1 year
      const fileUrl = signedError ? supabase.storage.from('project-files').getPublicUrl(filePath).data.publicUrl : signedData.signedUrl;

      // 3. Create document record
      const { error: dbError } = await supabase.from('budget_files').insert({
        budget_id: budgetId,
        file_name: title,
        file_path: fileUrl, // we store the url in file_path
        file_type: category || 'General',
        file_size: file.size,
      });
      if (dbError) throw dbError;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_files'] }),
  });
}

export function useDeleteBudgetFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // we could also delete from storage but usually we just delete the db record or mark inactive
      const { error } = await supabase.from('budget_files').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_files'] }),
  });
}

export function useCopyOpportunityFilesToBudget() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ opportunityId, budgetId }: { opportunityId: string, budgetId: string }) => {
      // Fetch opportunity files
      const { data: oppFiles, error: fetchError } = await supabase
        .from('opportunity_files')
        .select('*')
        .eq('opportunity_id', opportunityId);

      if (fetchError) throw fetchError;
      if (!oppFiles || oppFiles.length === 0) return;

      // Prepare payload for budget files
      const payload = oppFiles.map(f => ({
        budget_id: budgetId,
        file_name: f.file_name,
        file_path: f.file_path, // Reuse existing URL
        file_type: 'Oportunidad (Adjunto original)',
        file_size: f.file_size
      }));

      const { error: insertError } = await supabase.from('budget_files').insert(payload);
      if (insertError) throw insertError;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['budget_files'] }),
  });
}

// ========== BUDGET DICTIONARIES (autocomplete) ==========
export function useItemDictionary() {
  return useQuery({
    queryKey: ['budget_item_dictionary'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_items')
        .select('description, unit, unit_price_ars, cost_type')
        .order('description');
      if (error) throw error;
      // Deduplicate by description (keep latest price)
      const map = new Map<string, { description: string; unit: string; unit_price_ars: number; cost_type: string }>();
      (data || []).forEach((item: any) => {
        if (item.description && !map.has(item.description)) {
          map.set(item.description, item);
        }
      });
      return Array.from(map.values());
    },
    staleTime: 60_000,
  });
}

export function useSectionDictionary() {
  return useQuery({
    queryKey: ['budget_section_dictionary'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budget_sections')
        .select('name, ordinal')
        .order('name');
      if (error) throw error;
      // Deduplicate by name
      const map = new Map<string, { name: string; ordinal: string }>();
      (data || []).forEach((s: any) => {
        if (s.name && !map.has(s.name)) {
          map.set(s.name, s);
        }
      });
      return Array.from(map.values());
    },
    staleTime: 60_000,
  });
}

export function useFuelVehicles() {
  return useQuery({
    queryKey: ['fuel_vehicles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fuel_vehicles').select('*').eq('status', 'active').order('code');
      if (error) throw error;
      return data as FuelVehicle[];
    },
  });
}

export function useCreateFuelVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vehicle: Partial<FuelVehicle>) => {
      const { data, error } = await supabase.from('fuel_vehicles').insert({ ...vehicle, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_vehicles'] }),
  });
}

export function useUpdateFuelVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FuelVehicle> & { id: string }) => {
      const { error } = await supabase.from('fuel_vehicles').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_vehicles'] }),
  });
}

export function useDeleteFuelVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('fuel_vehicles').update({ status: 'inactive' }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_vehicles'] }),
  });
}

export function useFuelLoads() {
  return useQuery({
    queryKey: ['fuel_loads'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fuel_loads').select('*').order('load_date', { ascending: false }).limit(1000);
      if (error) throw error;
      return data as FuelLoad[];
    },
  });
}

export async function checkFuelLoadDuplicate(params: {
  remito_number?: string | null;
  voucher_number?: string | null;
  plate?: string | null;
  load_date?: string | null;
  liters?: number | null;
}): Promise<FuelLoad | null> {
  const { remito_number, voucher_number, plate, load_date, liters } = params;

  // 1. Match por número de remito
  if (remito_number && remito_number.trim()) {
    const cleanRemito = remito_number.trim();
    const { data } = await supabase
      .from('fuel_loads')
      .select('*')
      .or(`remito_number.ilike.%${cleanRemito}%,voucher_number.ilike.%${cleanRemito}%`)
      .limit(1);
    if (data && data.length > 0) return data[0] as FuelLoad;
  }

  // 2. Match por número de vale / voucher
  if (voucher_number && voucher_number.trim()) {
    const cleanVoucher = voucher_number.trim();
    const { data } = await supabase
      .from('fuel_loads')
      .select('*')
      .or(`voucher_number.ilike.%${cleanVoucher}%,remito_number.ilike.%${cleanVoucher}%`)
      .limit(1);
    if (data && data.length > 0) return data[0] as FuelLoad;
  }

  // 3. Match por Fecha + Patente + Litros (±0.5 L)
  if (load_date && plate && liters) {
    const cleanPlate = plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const minL = Math.max(0, liters - 0.5);
    const maxL = liters + 0.5;

    const { data } = await supabase
      .from('fuel_loads')
      .select('*')
      .eq('load_date', load_date)
      .gte('liters', minL)
      .lte('liters', maxL);

    if (data && data.length > 0) {
      const match = data.find(l => l.plate && l.plate.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() === cleanPlate);
      if (match) return match as FuelLoad;
    }
  }

  return null;
}

export function useCreateFuelLoad() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (load: Partial<FuelLoad>) => {
      const { data, error } = await supabase.from('fuel_loads').insert({ ...load, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;

      if (load.vehicle_id) {
        const vehicleUpdates: Record<string, number> = {};
        if (load.odometer_km) vehicleUpdates.current_km = load.odometer_km;
        if (load.hourmeter) vehicleUpdates.current_hours = load.hourmeter;
        if (Object.keys(vehicleUpdates).length > 0) {
          await supabase.from('fuel_vehicles').update(vehicleUpdates).eq('id', load.vehicle_id);
        }
      }

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['fuel_loads'] });
      qc.invalidateQueries({ queryKey: ['fuel_vehicles'] });
    },
  });
}

export function useUpdateFuelLoad() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FuelLoad> & { id: string }) => {
      const { error } = await supabase.from('fuel_loads').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_loads'] }),
  });
}

export function useDeleteFuelLoad() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('fuel_loads').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_loads'] }),
  });
}

export function useFuelBatanMovements() {
  return useQuery({
    queryKey: ['fuel_batan_movements'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fuel_batan_movements').select('*').order('movement_date', { ascending: false }).limit(100);
      if (error) throw error;
      return data as FuelBatanMovement[];
    },
  });
}

export function useCreateFuelBatanMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (mov: Partial<FuelBatanMovement>) => {
      const { data, error } = await supabase.from('fuel_batan_movements').insert({ ...mov, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_batan_movements'] }),
  });
}

export function useUpdateFuelBatanMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FuelBatanMovement> & { id: string }) => {
      const { error } = await supabase.from('fuel_batan_movements').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_batan_movements'] }),
  });
}

export function useDeleteFuelBatanMovement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('fuel_batan_movements').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_batan_movements'] }),
  });
}

export function useFuelReconciliation() {
  return useQuery({
    queryKey: ['fuel_reconciliation'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fuel_monthly_reconciliation').select('*').order('year', { ascending: false }).order('month', { ascending: false });
      if (error) throw error;
      return data as FuelMonthlyReconciliation[];
    },
  });
}

export function useUpdateFuelReconciliation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<FuelMonthlyReconciliation> & { id: string }) => {
      const { error } = await supabase.from('fuel_monthly_reconciliation').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fuel_reconciliation'] }),
  });
}

// ========== VEHICLE DAILY REPORTS ==========
export function useVehicleDailyReports(vehicleId?: string) {
  return useQuery({
    queryKey: ['vehicle_daily_reports', vehicleId],
    queryFn: async () => {
      let q = supabase
        .from('vehicle_daily_reports')
        .select('*, vehicle:fuel_vehicles(id, code, description, plate, vehicle_type), project:projects(id, name)')
        .order('report_date', { ascending: false })
        .limit(100);
      if (vehicleId) q = q.eq('vehicle_id', vehicleId);
      const { data, error } = await q;
      if (error) throw error;
      return data as VehicleDailyReport[];
    },
  });
}

export function useCreateVehicleDailyReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (report: Partial<VehicleDailyReport>) => {
      // 1. Insert the report
      const { data, error } = await supabase
        .from('vehicle_daily_reports')
        .insert({ ...report, tenant_id: ECAR_TENANT_ID })
        .select()
        .single();
      if (error) throw error;

      // 2. Update vehicle: km + condition
      if (report.vehicle_id) {
        const vehicleUpdates: Record<string, unknown> = {
          vehicle_condition: report.vehicle_condition_after || 'operativo',
        };
        if (report.odometer_km) {
          vehicleUpdates.current_km = report.odometer_km;
        }
        if (report.hourmeter) {
          vehicleUpdates.current_hours = report.hourmeter;
        }
        // 3. If damage â†’ set maintenance
        if (report.has_damage && report.damage_description) {
          const today = new Date().toISOString().slice(0, 10);
          vehicleUpdates.next_maintenance_date = today;
          vehicleUpdates.maintenance_notes = `[REPORTE] ${report.damage_description.substring(0, 200)}`;
        }
        await supabase.from('fuel_vehicles').update(vehicleUpdates).eq('id', report.vehicle_id);
      }

      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicle_daily_reports'] });
      qc.invalidateQueries({ queryKey: ['fuel_vehicles'] });
    },
  });
}

export function useUpdateVehicleDailyReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: { id: string; updates: Partial<VehicleDailyReport> }) => {
      const { data, error } = await supabase
        .from('vehicle_daily_reports')
        .update(params.updates)
        .eq('id', params.id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['vehicle_daily_reports'] });
    },
  });
}

// ========== PROJECT HUB: FILTERED HOOKS ==========

export function useProjectEmployees(projectId?: string) {
  return useQuery({
    queryKey: ['project_employees', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('employees')
        .select('*, category:union_categories(id, name, daily_rate_ars)')
        .eq('current_project_id', projectId!)
        .eq('employment_status', 'active')
        .order('full_name');
      if (error) throw error;
      return data as Employee[];
    },
    enabled: !!projectId,
  });
}

export function useProjectInventoryMovements(projectId?: string) {
  return useQuery({
    queryKey: ['project_inventory_movements', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('inventory_movements')
        .select('*, item:inventory_items(id, name, unit, category)')
        .eq('project_id', projectId!)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as InventoryMovement[];
    },
    enabled: !!projectId,
  });
}

export function useProjectToolAssignments(projectId?: string) {
  return useQuery({
    queryKey: ['project_tool_assignments', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('tool_assignments')
        .select('*, item:inventory_items(id, name), employee:employees(id, full_name)')
        .eq('project_id', projectId!)
        .order('assigned_date', { ascending: false });
      if (error) throw error;
      return data as ToolAssignment[];
    },
    enabled: !!projectId,
  });
}

export function useProjectFuelLoads(projectId?: string) {
  return useQuery({
    queryKey: ['project_fuel_loads', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fuel_loads')
        .select('*')
        .eq('project_id', projectId!)
        .order('load_date', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as FuelLoad[];
    },
    enabled: !!projectId,
  });
}

export function useProjectPurchaseRequests(projectId?: string) {
  return useQuery({
    queryKey: ['project_purchase_requests', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_requests')
        .select('*, items:purchase_request_items(*)')
        .eq('project_id', projectId!)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as PurchaseRequest[];
    },
    enabled: !!projectId,
  });
}

export function useProjectBudgets(projectId?: string) {
  return useQuery({
    queryKey: ['project_budgets', projectId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('project_id', projectId!)
        .order('version', { ascending: false });
      if (error) throw error;
      return data as Budget[];
    },
    enabled: !!projectId,
  });
}

// ========== PIPELINE DE OPORTUNIDADES ==========
export function useOpportunities() {
  return useQuery({
    queryKey: ['opportunities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*, project:projects(id, name), files:opportunity_files(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as Opportunity[];
    },
  });
}

export function useCreateOpportunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (opp: Partial<Opportunity>) => {
      const { data, error } = await supabase.from('opportunities').insert({ ...opp, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['opportunities'] }),
  });
}

export function useUpdateOpportunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Opportunity> & { id: string }) => {
      const { error } = await supabase.from('opportunities').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['opportunities'] }),
  });
}

export function useDeleteOpportunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      // 1. Eliminar archivos asociados en la base de datos para evitar FK conflict
      await supabase.from('opportunity_files').delete().eq('opportunity_id', id);

      // 2. Desvincular presupuestos asociados (setear a null)
      await supabase.from('budgets').update({ opportunity_id: null }).eq('opportunity_id', id);

      // 3. Eliminar la oportunidad
      const { error } = await supabase.from('opportunities').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['opportunities'] }),
  });
}

export function useUploadOpportunityFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ opportunityId, file, title, category, observations, uploadedBy }: { opportunityId: string; file: File; title: string; category: string; observations: string; uploadedBy: string }) => {
      // 1. Upload to storage
      const ext = file.name.split('.').pop() || '';
      const filePath = `${opportunityId}/${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('opportunity-files').upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });
      if (uploadError) throw uploadError;

      // 2. Get Public URL
      const { data: publicUrlData } = supabase.storage.from('opportunity-files').getPublicUrl(filePath);
      const fileUrl = publicUrlData.publicUrl;

      // 3. Create DB record
      const { error: dbError } = await supabase.from('opportunity_files').insert({
        tenant_id: ECAR_TENANT_ID,
        opportunity_id: opportunityId,
        title,
        category,
        file_url: fileUrl,
        file_type: ext.toLowerCase(),
        file_size: file.size,
        observations,
        uploaded_by: uploadedBy
      });
      if (dbError) throw dbError;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['opportunities'] }),
  });
}

export function useDeleteOpportunityFile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('opportunity_files').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['opportunities'] }),
  });
}

// ========== Ã“RDENES DE COMPRA ==========
export function usePurchaseOrders() {
  return useQuery({
    queryKey: ['purchase_orders'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchase_orders')
        .select('*, project:projects(id, name), supplier:suppliers(id, name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as PurchaseOrder[];
    },
  });
}

export function useCreatePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (po: Partial<PurchaseOrder>) => {
      const { data, error } = await supabase.from('purchase_orders').insert({ ...po, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['purchase_orders'] }),
  });
}

export function useUpdatePurchaseOrder() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<PurchaseOrder> & { id: string }) => {
      const { error } = await supabase.from('purchase_orders').update({ ...updates, updated_at: new Date().toISOString() }).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['purchase_orders'] }),
  });
}

// ========== NO CONFORMIDADES ==========
export function useNonConformities() {
  return useQuery({
    queryKey: ['nonconformities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('nonconformities')
        .select('*, project:projects(id, name)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as NonConformity[];
    },
  });
}

export function useCreateNonConformity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (nc: Partial<NonConformity>) => {
      const { data, error } = await supabase.from('nonconformities').insert({ ...nc, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['nonconformities'] }),
  });
}

export function useUpdateNonConformity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<NonConformity> & { id: string }) => {
      const { error } = await supabase.from('nonconformities').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['nonconformities'] }),
  });
}

// ========== CAMBIOS DE ALCANCE Y ADICIONALES ==========
export function useScopeChanges(projectId?: string) {
  return useQuery({
    queryKey: ['scope_changes', projectId],
    queryFn: async () => {
      let q = supabase.from('scope_changes').select('*, project:projects(id, name)').order('created_at', { ascending: false });
      if (projectId) q = q.eq('project_id', projectId);
      const { data, error } = await q;
      if (error) throw error;
      return data as ScopeChange[];
    },
  });
}

export function useCreateScopeChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sc: Partial<ScopeChange>) => {
      const { data, error } = await supabase.from('scope_changes').insert({ ...sc, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scope_changes'] }),
  });
}

export function useUpdateScopeChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ScopeChange> & { id: string }) => {
      const { error } = await supabase.from('scope_changes').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['scope_changes'] }),
  });
}

// ========== SUPPLIER EVALUATION ==========
export function useSupplierEvaluations() {
  return useQuery({
    queryKey: ['supplier_evaluations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('supplier_evaluations')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as SupplierEvaluation[];
    },
  });
}

export function useCreateSupplierEvaluation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ev: Partial<SupplierEvaluation>) => {
      const { data, error } = await supabase.from('supplier_evaluations').insert({ ...ev, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['supplier_evaluations'] }),
  });
}

/* â”€â”€ WhatsApp Conversations (CRM) â”€â”€ */
export function useWhatsappConversations() {
  return useQuery({
    queryKey: ['whatsapp_conversations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('whatsapp_conversations')
        .select('*')
        .order('updated_at', { ascending: false });
      if (error) throw error;
      return data as { id: string; phone: string; messages: { role: string; content: string; timestamp?: string }[]; last_intent: string | null; pending_data: any; updated_at: string; created_at: string }[];
    },
    refetchInterval: 15000, // Auto-refresh every 15s
  });
}



// â”€â”€â”€ Weekly Payments â”€â”€â”€
export function useWeeklyPayments() {
  return useQuery({
    queryKey: ['weekly_payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('weekly_payments')
        .select('*')
        .order('payment_date', { ascending: false })
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
  });
}

export function useCreateWeeklyPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { payment_date: string; responsible: string; notes?: string }) => {
      const { data, error } = await supabase.from('weekly_payments').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['weekly_payments'] }),
  });
}

export function useUpdateWeeklyPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string;[key: string]: any }) => {
      const { error } = await supabase.from('weekly_payments').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['weekly_payments'] }),
  });
}

export function useDeleteWeeklyPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('weekly_payments').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['weekly_payments'] }),
  });
}

export function useWeeklyPaymentItems(paymentId: string | null) {
  return useQuery({
    queryKey: ['weekly_payment_items', paymentId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('weekly_payment_items')
        .select('*')
        .eq('payment_id', paymentId!)
        .order('orden', { ascending: true });
      if (error) throw error;
      return data;
    },
    enabled: !!paymentId,
  });
}

export function useCreateWeeklyPaymentItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data, error } = await supabase.from('weekly_payment_items').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['weekly_payment_items', v.payment_id] }),
  });
}

export function useUpdateWeeklyPaymentItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; payment_id: string;[key: string]: any }) => {
      const { error } = await supabase.from('weekly_payment_items').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => qc.invalidateQueries({ queryKey: ['weekly_payment_items', v.payment_id] }),
  });
}

export function useDeleteWeeklyPaymentItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payment_id: _payment_id }: { id: string; payment_id: string }) => {
      const { error } = await supabase.from('weekly_payment_items').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_d, v: any) => qc.invalidateQueries({ queryKey: ['weekly_payment_items', v.payment_id] }),
  });
}

// ─── All Worker Payment Items (for metrics) ───
export function useAllWorkerPaymentItems() {
  return useQuery({
    queryKey: ['worker_payment_items_all'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('weekly_payment_items')
        .select('*, payment:weekly_payments(payment_date)')
        .eq('source_type', 'sueldos_obreros');
      if (error) throw error;
      return data as Array<{
        id: string; concepto: string; monto: number; alias_cbu: string;
        titular_cuenta: string; observaciones: string; pagado: boolean;
        created_at?: string; payment: { payment_date: string } | null;
      }>;
    },
  });
}

// ─── Weekly Payroll Details ───
export function useWeeklyPayrollDetails(weeklyPaymentItemId: string | null) {
  return useQuery({
    queryKey: ['weekly_payroll_details', weeklyPaymentItemId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('weekly_payroll_details')
        .select('*, employee:employees(*)')
        .eq('weekly_payment_item_id', weeklyPaymentItemId!);
      if (error) throw error;
      return data as any[];
    },
    enabled: !!weeklyPaymentItemId,
  });
}

export function useCreateWeeklyPayrollDetail() {
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data, error } = await supabase.from('weekly_payroll_details').insert(payload).select().single();
      if (error) throw error;
      return data;
    },
  });
}

export function useUpdateWeeklyPayrollDetail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: { id: string;[key: string]: any }) => {
      const { error } = await supabase.from('weekly_payroll_details').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_d, v: any) => {
      if (v.weekly_payment_item_id) {
        qc.invalidateQueries({ queryKey: ['weekly_payroll_details', v.weekly_payment_item_id] });
      }
    },
  });
}

export function useDeleteWeeklyPayrollDetail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('weekly_payroll_details').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: (_d, v: any) => {
      if (v.weekly_payment_item_id) {
        qc.invalidateQueries({ queryKey: ['weekly_payroll_details', v.weekly_payment_item_id] });
      }
    },
  });
}

// ========== LOGISTICS MODULE ==========

// ========== AUDIT LOGS ==========
export function useAuditLogs() {
  return useQuery({
    queryKey: ['audit_logs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3000);
      if (error) throw error;
      return data;
    },
    refetchInterval: 30000,
  });
}

export interface DbTableStat {
  table: string;
  label: string;
  rows: number;
  avgRowBytes: number;
  estimatedBytes: number;
}

const MONITORED_DB_TABLES: Array<{ table: string; label: string; avgRowBytes: number }> = [
  { table: 'audit_logs', label: 'Logs de Auditoría', avgRowBytes: 620 },
  { table: 'inventory_movements', label: 'Movimientos de Pañol', avgRowBytes: 480 },
  { table: 'inventory_items', label: 'Artículos de Inventario', avgRowBytes: 750 },
  { table: 'fuel_loads', label: 'Cargas de Combustible', avgRowBytes: 850 },
  { table: 'vehicle_daily_reports', label: 'Partes Diarios Flota', avgRowBytes: 1400 },
  { table: 'purchase_requests', label: 'Pedidos de Compra', avgRowBytes: 650 },
  { table: 'purchase_orders', label: 'Órdenes de Compra', avgRowBytes: 900 },
  { table: 'weekly_payments', label: 'Liquidaciones Semanales', avgRowBytes: 580 },
  { table: 'cheques', label: 'Cartera de Cheques', avgRowBytes: 720 },
  { table: 'fleet_maintenance_orders', label: 'Órdenes de Taller', avgRowBytes: 950 },
  { table: 'projects', label: 'Obras / Proyectos', avgRowBytes: 680 },
  { table: 'employees', label: 'Personal / RRHH', avgRowBytes: 640 },
];

export function useDatabaseMemoryStats() {
  return useQuery({
    queryKey: ['db_memory_stats'],
    queryFn: async (): Promise<DbTableStat[]> => {
      const results = await Promise.all(
        MONITORED_DB_TABLES.map(async t => {
          try {
            const { count, error } = await supabase
              .from(t.table)
              .select('*', { count: 'exact', head: true });
            const rows = !error && typeof count === 'number' ? count : 0;
            return {
              table: t.table,
              label: t.label,
              rows,
              avgRowBytes: t.avgRowBytes,
              estimatedBytes: rows * t.avgRowBytes,
            };
          } catch {
            return {
              table: t.table,
              label: t.label,
              rows: 0,
              avgRowBytes: t.avgRowBytes,
              estimatedBytes: 0,
            };
          }
        })
      );
      return results.sort((a, b) => b.estimatedBytes - a.estimatedBytes);
    },
    staleTime: 60000,
  });
}

export function useCreateAuditLog() {
  return useMutation({
    mutationFn: async (payload: { user_id: string; user_name: string; action_type: string; module: string; duration_seconds?: number; details?: any }) => {
      const { error } = await supabase.from('audit_logs').insert({ ...payload, tenant_id: ECAR_TENANT_ID });
      if (error) console.error('Audit log failed:', error);
    }
  });
}



// ========== LOGISTICS MODULE ==========

export function useAllFuelVehicles() {
  return useQuery({
    queryKey: ['all_fuel_vehicles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('fuel_vehicles').select('*').order('code');
      if (error) throw error;
      return data as FuelVehicle[];
    },
  });
}

export function useLogisticsDeliveries(enabled = true) {
  return useQuery({
    queryKey: ['logistics_deliveries'],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('logistics_deliveries')
        .select('*, project:projects(id, name), vehicle:fuel_vehicles(id, code, description, plate), items:logistics_delivery_items(*)')
        .order('delivery_date', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as LogisticsDelivery[];
    },
  });
}

export function useCreateLogisticsDelivery() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ items, ...delivery }: Partial<LogisticsDelivery> & { items?: Partial<LogisticsDeliveryItem>[] }) => {
      const { data, error } = await supabase
        .from('logistics_deliveries')
        .insert({ ...delivery, tenant_id: ECAR_TENANT_ID })
        .select()
        .single();
      if (error) throw error;
      if (items?.length) {
        const { error: itemErr } = await supabase
          .from('logistics_delivery_items')
          .insert(items.map(i => ({ ...i, delivery_id: data.id })));
        if (itemErr) throw itemErr;
      }
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logistics_deliveries'] }),
  });
}

export function useUpdateLogisticsDelivery() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<LogisticsDelivery> & { id: string }) => {
      const { error } = await supabase.from('logistics_deliveries').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logistics_deliveries'] }),
  });
}

export function useDeleteLogisticsDelivery() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('logistics_deliveries').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logistics_deliveries'] }),
  });
}

export function useLogisticsMaintenanceLog() {
  return useQuery({
    queryKey: ['logistics_maintenance_log'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('logistics_maintenance_log')
        .select('*, vehicle:fuel_vehicles(id, code, description, plate)')
        .order('date', { ascending: false })
        .limit(200);
      if (error) throw error;
      return data as LogisticsMaintenanceLog[];
    },
  });
}

export function useCreateLogisticsMaintenanceLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (log: Partial<LogisticsMaintenanceLog>) => {
      const { data, error } = await supabase
        .from('logistics_maintenance_log')
        .insert({ ...log, tenant_id: ECAR_TENANT_ID })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logistics_maintenance_log'] }),
  });
}

export function useUpdateLogisticsMaintenanceLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<LogisticsMaintenanceLog> & { id: string }) => {
      const { error } = await supabase.from('logistics_maintenance_log').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['logistics_maintenance_log'] }),
  });
}

export function useAITokenUsage() {
  return useQuery({
    queryKey: ['ai_token_usage'],
    queryFn: async () => {
      const { data, error } = await supabase.from('ai_token_usage').select('total_tokens, prompt_tokens, completion_tokens');
      if (error) throw error;
      const total = data?.reduce((acc, curr) => acc + curr.total_tokens, 0) || 0;
      const prompt = data?.reduce((acc, curr) => acc + curr.prompt_tokens, 0) || 0;
      const completion = data?.reduce((acc, curr) => acc + curr.completion_tokens, 0) || 0;
      const costUsd = (prompt / 1000000) * 0.15 + (completion / 1000000) * 0.60;
      return { total, prompt, completion, costUsd };
    },
    refetchInterval: 30000
  });
}

// ── Fleet Maintenance & Tires ──

export function useFleetMaintenanceOrders() {
  return useQuery({
    queryKey: ['fleet_maintenance_orders', ECAR_TENANT_ID],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fleet_maintenance_orders')
        .select('*, vehicle:fuel_vehicles(*)')
        .eq('tenant_id', ECAR_TENANT_ID)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as FleetMaintenanceOrder[];
    },
  });
}

export function useCreateFleetMaintenanceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<FleetMaintenanceOrder>) => {
      const { data, error } = await supabase.from('fleet_maintenance_orders').insert([{ ...payload, tenant_id: payload.tenant_id || ECAR_TENANT_ID }]).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => queryClient.invalidateQueries({ queryKey: ['fleet_maintenance_orders', data.tenant_id] }),
  });
}

export function useUpdateFleetMaintenanceOrder() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<FleetMaintenanceOrder> & { id: string }) => {
      const { data, error } = await supabase.from('fleet_maintenance_orders').update(payload).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => queryClient.invalidateQueries({ queryKey: ['fleet_maintenance_orders', data.tenant_id] }),
  });
}

export function useFleetTires() {
  return useQuery({
    queryKey: ['fleet_tires', ECAR_TENANT_ID],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('fleet_tires')
        .select('*, vehicle:fuel_vehicles(*)')
        .eq('tenant_id', ECAR_TENANT_ID)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as FleetTire[];
    },
  });
}

export function useCreateFleetTire() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<FleetTire>) => {
      const { data, error } = await supabase.from('fleet_tires').insert([{ ...payload, tenant_id: payload.tenant_id || ECAR_TENANT_ID }]).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => queryClient.invalidateQueries({ queryKey: ['fleet_tires', data.tenant_id] }),
  });
}

export function useUpdateFleetTire() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<FleetTire> & { id: string }) => {
      const { data, error } = await supabase.from('fleet_tires').update(payload).eq('id', id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => queryClient.invalidateQueries({ queryKey: ['fleet_tires', data.tenant_id] }),
  });
}


// ========== QUALITY ==========

export function useQualityChecklists(projectId?: string) {
  return useQuery({
    queryKey: ['quality_checklists', projectId],
    queryFn: async () => {
      let q = supabase.from('quality_checklists').select('*, project:projects(name), work_order:work_orders(id, code)');
      if (projectId) q = q.eq('project_id', projectId);
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return data as QualityChecklist[];
    },
  });
}

export function useCreateQualityChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<QualityChecklist>) => {
      const { data, error } = await supabase.from('quality_checklists').insert({ ...payload, tenant_id: ECAR_TENANT_ID }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quality_checklists'] }),
  });
}

export function useUpdateQualityChecklist() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updates }: Partial<QualityChecklist> & { id: string }) => {
      const { error } = await supabase.from('quality_checklists').update(updates).eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['quality_checklists'] }),
  });
}

// ========== CONTROL DE OBRA Y RENDIMIENTOS (ROQUE) ==========

export function useObraSectores(projectId?: string) {
  return useQuery({
    queryKey: ['obra_sectores', projectId],
    queryFn: async () => {
      let q = supabase.from('obra_sectores').select('*').eq('activo', true).order('nombre');
      if (projectId) q = q.eq('project_id', projectId);
      const { data, error } = await q;
      if (error) throw error;
      return data as ObraSector[];
    },
    enabled: !projectId || !!projectId,
  });
}

export function useCreateObraSector() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sector: Partial<ObraSector>) => {
      const { data, error } = await supabase
        .from('obra_sectores')
        .insert({ ...sector, tenant_id: ECAR_TENANT_ID })
        .select()
        .single();
      if (error) throw error;
      return data as ObraSector;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['obra_sectores'] }),
  });
}

export function useObraControlTareas(projectId?: string, fecha?: string) {
  return useQuery({
    queryKey: ['obra_control_tareas', projectId, fecha],
    queryFn: async () => {
      let q = supabase
        .from('obra_control_tareas')
        .select(`
          *,
          project:projects(id, name),
          sector:obra_sectores(*),
          wbs_element:wbs_elements(id, name),
          budget_item:budget_items(id, description, unit),
          paradas:obra_registro_paradas(*)
        `)
        .order('fecha_plan', { ascending: false })
        .order('created_at', { ascending: false });

      if (projectId) q = q.eq('project_id', projectId);
      if (fecha) q = q.eq('fecha_plan', fecha);

      const { data, error } = await q.limit(100);
      if (error) throw error;
      return data as ObraControlTarea[];
    },
  });
}

export function useCreateObraControlTarea() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (tarea: Partial<ObraControlTarea>) => {
      // Auto-generar código si no viene
      let codigo = tarea.codigo_tarea;
      if (!codigo) {
        const rnd = Math.floor(1000 + Math.random() * 9000);
        codigo = `T-${rnd}`;
      }

      // Cálculos iniciales de planificación
      const cantPlan = Number(tarea.cantidad_plan) || 0;
      const persPlan = Number(tarea.personal_plan_count) || 1;
      const rendObj = Number(tarea.rendimiento_objetivo_h) || 0;

      // Estimar horas planificadas basadas en horario
      let hsPlan = 8;
      if (tarea.hora_inicio_plan && tarea.hora_fin_plan) {
        const [h1, m1] = tarea.hora_inicio_plan.split(':').map(Number);
        const [h2, m2] = tarea.hora_fin_plan.split(':').map(Number);
        const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diff > 0) hsPlan = diff / 60;
      }
      const hhPlan = persPlan * hsPlan;

      const payload = {
        ...tarea,
        codigo_tarea: codigo,
        tenant_id: ECAR_TENANT_ID,
        hh_plan: hhPlan,
        rendimiento_objetivo_h: rendObj || (hsPlan > 0 ? Number((cantPlan / hsPlan).toFixed(2)) : 0),
        estado: 'abierta',
      };

      const { data, error } = await supabase
        .from('obra_control_tareas')
        .insert(payload)
        .select()
        .single();
      if (error) throw error;
      return data as ObraControlTarea;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['obra_control_tareas'] });
    },
  });
}

export function useCerrarObraControlTarea() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      hora_inicio_real,
      hora_fin_real,
      cantidad_real,
      personal_real_count,
      minutos_parada,
      motivo_desvio,
      observaciones,
      accion_correctiva,
      responsable_accion,
      fecha_compromiso_accion,
      paradas = []
    }: {
      id: string;
      hora_inicio_real: string;
      hora_fin_real: string;
      cantidad_real: number;
      personal_real_count: number;
      minutos_parada: number;
      motivo_desvio?: string;
      observaciones?: string;
      accion_correctiva?: string;
      responsable_accion?: string;
      fecha_compromiso_accion?: string;
      paradas?: Array<{ motivo: string; minutos: number; detalle?: string }>;
    }) => {
      // 1. Obtener la tarea para comparar con lo planificado
      const { data: tareaActual, error: fetchErr } = await supabase
        .from('obra_control_tareas')
        .select('*')
        .eq('id', id)
        .single();
      if (fetchErr) throw fetchErr;

      // 2. Calcular horas trabajadas reales
      let hsReales = 8;
      if (hora_inicio_real && hora_fin_real) {
        const [h1, m1] = hora_inicio_real.split(':').map(Number);
        const [h2, m2] = hora_fin_real.split(':').map(Number);
        const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
        if (diff > 0) hsReales = Number((diff / 60).toFixed(2));
      }

      const minParada = Number(minutos_parada) || 0;
      const hsParada = minParada / 60;
      const hsProductivas = Math.max(0, Number((hsReales - hsParada).toFixed(2)));
      const cantReal = Number(cantidad_real) || 0;
      const cantPlan = Number(tareaActual.cantidad_plan) || 1;
      const persReal = Number(personal_real_count) || Number(tareaActual.personal_plan_count) || 1;
      const hhReal = Number((persReal * hsReales).toFixed(2));

      // Fórmulas exactas del Excel de Roque
      const cumplimientoPct = Number(((cantReal / cantPlan) * 100).toFixed(1));
      const rendRealH = hsProductivas > 0 ? Number((cantReal / hsProductivas).toFixed(2)) : 0;
      const hhPorUnidad = cantReal > 0 ? Number((hhReal / cantReal).toFixed(3)) : 0;
      const utilizacionTiempoPct = hsReales > 0 ? Number(((hsProductivas / hsReales) * 100).toFixed(1)) : 100;
      const rendObjetivo = Number(tareaActual.rendimiento_objetivo_h) || 0;
      const indiceProductividad = rendObjetivo > 0 ? Number((rendRealH / rendObjetivo).toFixed(2)) : 1;
      const desvioHoras = Number((hsReales - (tareaActual.hh_plan / (tareaActual.personal_plan_count || 1))).toFixed(2));

      // 3. Actualizar la tarea en BD
      const { data: updatedTarea, error: updateErr } = await supabase
        .from('obra_control_tareas')
        .update({
          estado: 'cerrada',
          fecha_cierre: new Date().toISOString().split('T')[0],
          hora_inicio_real,
          hora_fin_real,
          horas_reales: hsReales,
          minutos_parada: minParada,
          horas_productivas: hsProductivas,
          cantidad_real: cantReal,
          personal_real_count: persReal,
          hh_real: hhReal,
          cumplimiento_pct: cumplimientoPct,
          rendimiento_real_h: rendRealH,
          hh_por_unidad: hhPorUnidad,
          utilizacion_tiempo_pct: utilizacionTiempoPct,
          indice_productividad: indiceProductividad,
          desvio_horas: desvioHoras,
          motivo_desvio: motivo_desvio || null,
          observaciones: observaciones || null,
          accion_correctiva: accion_correctiva || null,
          responsable_accion: responsable_accion || null,
          fecha_compromiso_accion: fecha_compromiso_accion || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();

      if (updateErr) throw updateErr;

      // 4. Si hay paradas desglosadas, insertarlas en obra_registro_paradas
      if (paradas.length > 0) {
        const paradasRows = paradas.map(p => ({
          tenant_id: ECAR_TENANT_ID,
          tarea_id: id,
          project_id: tareaActual.project_id,
          fecha: tareaActual.fecha_plan,
          duracion_minutos: p.minutos,
          motivo_parada: p.motivo,
          submotivo: p.detalle || null,
          impacto_hh: Number(((p.minutos / 60) * persReal).toFixed(2)),
        }));
        await supabase.from('obra_registro_paradas').insert(paradasRows);
      }

      return updatedTarea as ObraControlTarea;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['obra_control_tareas'] });
      qc.invalidateQueries({ queryKey: ['partes_diarios'] });
    },
  });
}

export function useUpdateObraControlTarea() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<ObraControlTarea> }) => {
      const toUpdate: any = { ...updates, updated_at: new Date().toISOString() };

      if (toUpdate.cantidad_plan !== undefined || toUpdate.personal_plan_count !== undefined) {
        const persPlan = Number(toUpdate.personal_plan_count) || 1;
        let hsPlan = 8;
        if (toUpdate.hora_inicio_plan && toUpdate.hora_fin_plan) {
          const [h1, m1] = toUpdate.hora_inicio_plan.split(':').map(Number);
          const [h2, m2] = toUpdate.hora_fin_plan.split(':').map(Number);
          const diff = (h2 * 60 + m2) - (h1 * 60 + m1);
          if (diff > 0) hsPlan = diff / 60;
        }
        toUpdate.hh_plan = persPlan * hsPlan;
      }

      if (toUpdate.cantidad_real !== undefined && toUpdate.cantidad_plan !== undefined) {
        const cReal = Number(toUpdate.cantidad_real) || 0;
        const cPlan = Number(toUpdate.cantidad_plan) || 1;
        toUpdate.cumplimiento_pct = Number(((cReal / cPlan) * 100).toFixed(1));
      }

      const { data, error } = await supabase
        .from('obra_control_tareas')
        .update(toUpdate)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as ObraControlTarea;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['obra_control_tareas'] });
      qc.invalidateQueries({ queryKey: ['partes_diarios'] });
    },
  });
}

export function useDeleteObraControlTarea() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('obra_control_tareas')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return id;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['obra_control_tareas'] });
      qc.invalidateQueries({ queryKey: ['partes_diarios'] });
    },
  });
}

export function useConsolidarTareaEnParteDiario() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ tareaId, parteId }: { tareaId: string; parteId: string }) => {
      // 1. Obtener tarea
      const { data: tarea, error: tErr } = await supabase
        .from('obra_control_tareas')
        .select('*')
        .eq('id', tareaId)
        .single();
      if (tErr) throw tErr;

      // 2. Obtener parte diario
      const { data: parte, error: pErr } = await supabase
        .from('parte_diario')
        .select('*')
        .eq('id', parteId)
        .single();
      if (pErr) throw pErr;

      // 3. Anexar al trabajo realizado del parte
      const textoTarea = `\n- [Tarea ${tarea.codigo_tarea}] ${tarea.actividad} en ${tarea.sector_nombre || 'Sector general'}${tarea.manzana ? ` Mza ${tarea.manzana}` : ''}${tarea.nodos_tramo ? ` Tramo ${tarea.nodos_tramo}` : ''}: Realizado ${tarea.cantidad_real} ${tarea.unidad_medida} (Rendimiento: ${tarea.rendimiento_real_h} ${tarea.unidad_medida}/h, ${tarea.cumplimiento_pct}% cumplimiento).`;

      const nuevoTrabajo = parte.trabajo_realizado ? `${parte.trabajo_realizado}${textoTarea}` : textoTarea.trim();

      await supabase
        .from('parte_diario')
        .update({
          trabajo_realizado: nuevoTrabajo,
          // Vincular avance si corresponde
          avance_porcentual: Math.max(parte.avance_porcentual || 0, Math.min(100, Math.round(tarea.cumplimiento_pct))),
        })
        .eq('id', parteId);

      // Vincular tarea con parte
      await supabase
        .from('obra_control_tareas')
        .update({ parte_diario_id: parteId })
        .eq('id', tareaId);

      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['obra_control_tareas'] });
      qc.invalidateQueries({ queryKey: ['partes_diarios'] });
    },
  });
}

// ========== CATÁLOGO ACTIVIDADES ROQUE ==========

export function useObraActividadesCatalogo() {
  return useQuery({
    queryKey: ['obra_actividades_catalogo'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('obra_actividades_catalogo')
        .select('*')
        .eq('activo', true)
        .order('codigo', { ascending: true });
      if (error) throw error;
      return data as ObraActividadCatalogo[];
    },
  });
}

// ========== CUADRILLAS DE OBRA ==========

export function useObraCuadrillas(projectId?: string) {
  return useQuery({
    queryKey: ['obra_cuadrillas', projectId],
    queryFn: async () => {
      let q = supabase
        .from('obra_cuadrillas')
        .select('*')
        .eq('activo', true)
        .order('codigo', { ascending: true });

      if (projectId) {
        q = q.or(`project_id.is.null,project_id.eq.${projectId}`);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data as ObraCuadrilla[];
    },
  });
}

export function useCreateObraCuadrilla() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (cuadrilla: Partial<ObraCuadrilla>) => {
      const { data, error } = await supabase
        .from('obra_cuadrillas')
        .insert({
          ...cuadrilla,
          tenant_id: ECAR_TENANT_ID,
        })
        .select()
        .single();
      if (error) throw error;
      return data as ObraCuadrilla;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['obra_cuadrillas'] });
    },
  });
}

// ========== INFORMES SEMANALES DE HIGIENE Y SEGURIDAD ==========

export function useSeguridadInformesSemanales(projectId?: string) {
  return useQuery({
    queryKey: ['seguridad_informes_semanales', projectId],
    queryFn: async () => {
      let q = supabase
        .from('seguridad_informes_semanales')
        .select(`
          *,
          project:projects(id, name)
        `)
        .order('periodo_desde', { ascending: false })
        .order('created_at', { ascending: false });

      if (projectId) {
        q = q.eq('project_id', projectId);
      }

      const { data, error } = await q;
      if (error) throw error;
      return data as SeguridadInformeSemanal[];
    },
  });
}

export function useCreateSeguridadInformeSemanal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (informe: Partial<SeguridadInformeSemanal>) => {
      const { data, error } = await supabase
        .from('seguridad_informes_semanales')
        .insert({
          ...informe,
          tenant_id: ECAR_TENANT_ID,
        })
        .select()
        .single();
      if (error) throw error;
      return data as SeguridadInformeSemanal;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seguridad_informes_semanales'] });
    },
  });
}

export function useUpdateSeguridadInformeSemanal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<SeguridadInformeSemanal> }) => {
      const { data, error } = await supabase
        .from('seguridad_informes_semanales')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data as SeguridadInformeSemanal;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seguridad_informes_semanales'] });
    },
  });
}

export function useDeleteSeguridadInformeSemanal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('seguridad_informes_semanales')
        .delete()
        .eq('id', id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['seguridad_informes_semanales'] });
    },
  });
}

// ========== NOTAS DE PEDIDO SEMANALES (LOGÍSTICA -> COMPRAS) ==========
async function generateNextOrderNoteCode(originType: 'nota_semanal' | 'pedido_obra'): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = originType === 'pedido_obra' ? `POB-${year}-` : `NP-${year}-`;
  const { data } = await supabase
    .from('weekly_order_notes')
    .select('code')
    .ilike('code', `${prefix}%`)
    .order('code', { ascending: false })
    .limit(1);

  let nextNum = 1;
  const lastCode = data?.[0]?.code;
  if (lastCode) {
    const tail = parseInt(lastCode.slice(prefix.length), 10);
    if (!isNaN(tail)) nextNum = tail + 1;
  }
  return `${prefix}${String(nextNum).padStart(3, '0')}`;
}

export function useWeeklyOrderNotes() {
  return useQuery({
    queryKey: ['weekly_order_notes'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('weekly_order_notes')
        .select(
          '*, project:projects(id, name), items:weekly_order_note_items(*, quotes:weekly_order_note_quotes(*))'
        )
        .order('created_at', { ascending: false });
      if (error) throw error;
      const notes = (data || []) as WeeklyOrderNote[];

      const noteIds = notes.map(n => n.id);
      const legacyPoIds = notes.map(n => n.generated_po_id).filter(Boolean) as string[];
      const poMapByNote = new Map<string, PurchaseOrder[]>();

      if (noteIds.length > 0) {
        const { data: linkedPos } = await supabase
          .from('purchase_orders')
          .select('*, project:projects(id, name), supplier:suppliers(id, name)')
          .in('weekly_order_note_id', noteIds)
          .order('created_at', { ascending: true });

        (linkedPos || []).forEach((po: any) => {
          const nid = po.weekly_order_note_id;
          if (!nid) return;
          const arr = poMapByNote.get(nid) || [];
          arr.push(po as PurchaseOrder);
          poMapByNote.set(nid, arr);
        });

        // Fallback for any legacy note linked only via generated_po_id
        if (legacyPoIds.length > 0) {
          const existingPoIds = new Set((linkedPos || []).map((p: any) => p.id));
          const missingIds = legacyPoIds.filter(id => !existingPoIds.has(id));
          if (missingIds.length > 0) {
            const { data: fallbackPos } = await supabase
              .from('purchase_orders')
              .select('*, project:projects(id, name), supplier:suppliers(id, name)')
              .in('id', missingIds);
            (fallbackPos || []).forEach((po: any) => {
              const owner = notes.find(n => n.generated_po_id === po.id);
              if (!owner) return;
              const arr = poMapByNote.get(owner.id) || [];
              arr.push(po as PurchaseOrder);
              poMapByNote.set(owner.id, arr);
            });
          }
        }
      }

      notes.forEach(n => {
        if (Array.isArray(n.items)) {
          n.items.sort((a, b) => (a.line_number || 0) - (b.line_number || 0));
        }
        n.purchase_orders = poMapByNote.get(n.id) || [];
      });
      return notes;
    },
  });
}

export function useCreateWeeklyOrderNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      note: Partial<WeeklyOrderNote>;
      items: Partial<WeeklyOrderNoteItem>[];
    }) => {
      const origin = payload.note.origin_type || 'nota_semanal';
      const code = payload.note.code || (await generateNextOrderNoteCode(origin));
      const { data: created, error } = await supabase
        .from('weekly_order_notes')
        .insert({
          ...payload.note,
          code,
          origin_type: origin,
          tenant_id: ECAR_TENANT_ID,
        })
        .select()
        .single();
      if (error) throw error;

      const validItems = (payload.items || []).filter(i => (i.description || '').trim() !== '');
      if (validItems.length > 0) {
        const rows = validItems.map((it, idx) => ({
          note_id: created.id,
          line_number: idx + 1,
          inventory_item_id: it.inventory_item_id || null,
          description: it.description!.trim(),
          measure: it.measure || null,
          item_type: it.item_type || 'insumo',
          requested_qty: Number(it.requested_qty) || 1,
          unit: it.unit || 'u',
          requested_unit_price: Number(it.requested_unit_price) || 0,
          priority: it.priority || 'normal',
          reason: it.reason || null,
          logistics_notes: it.logistics_notes || null,
          decision: 'pendiente',
          approved_qty: Number(it.requested_qty) || 1,
          approved_unit_price: Number(it.requested_unit_price) || 0,
          has_changes: false,
        }));
        const { error: itemsErr } = await supabase.from('weekly_order_note_items').insert(rows);
        if (itemsErr) throw itemsErr;
      }

      return created as WeeklyOrderNote;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useSaveWeeklyOrderNoteDraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      noteId: string;
      header: Partial<WeeklyOrderNote>;
      items: Array<Partial<WeeklyOrderNoteItem> & { id?: string }>;
      deletedItemIds?: string[];
    }) => {
      const { error: hdrErr } = await supabase
        .from('weekly_order_notes')
        .update({
          ...payload.header,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.noteId);
      if (hdrErr) throw hdrErr;

      if (payload.deletedItemIds && payload.deletedItemIds.length > 0) {
        const { error: delErr } = await supabase
          .from('weekly_order_note_items')
          .delete()
          .in('id', payload.deletedItemIds);
        if (delErr) throw delErr;
      }

      const validItems = payload.items.filter(i => (i.description || '').trim() !== '');
      for (let idx = 0; idx < validItems.length; idx++) {
        const it = validItems[idx];
        const qty = Number(it.requested_qty) || 1;
        const price = Number(it.requested_unit_price) || 0;
        const rowData = {
          note_id: payload.noteId,
          line_number: idx + 1,
          inventory_item_id: it.inventory_item_id || null,
          description: it.description!.trim(),
          measure: it.measure || null,
          item_type: it.item_type || 'insumo',
          requested_qty: qty,
          unit: it.unit || 'u',
          requested_unit_price: price,
          priority: it.priority || 'normal',
          reason: it.reason || null,
          logistics_notes: it.logistics_notes || null,
          approved_qty: qty,
          approved_unit_price: price,
          updated_at: new Date().toISOString(),
        };

        if (it.id && !it.id.startsWith('temp-')) {
          const { error: updErr } = await supabase
            .from('weekly_order_note_items')
            .update(rowData)
            .eq('id', it.id);
          if (updErr) throw updErr;
        } else {
          const { error: insErr } = await supabase
            .from('weekly_order_note_items')
            .insert({ ...rowData, decision: 'pendiente', has_changes: false });
          if (insErr) throw insErr;
        }
      }
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useSendWeeklyOrderNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (noteId: string) => {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('weekly_order_notes')
        .update({ status: 'por_revisar', sent_at: now, updated_at: now })
        .eq('id', noteId);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useDeleteWeeklyOrderNote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await supabase.from('weekly_order_notes').delete().eq('id', noteId);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useUploadOrderNoteQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      noteId: string;
      itemId: string;
      file: File;
      supplierName?: string;
      quotedAmount?: number | null;
      uploadedBy?: string;
    }) => {
      const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `${params.noteId}/${params.itemId}/${Date.now()}_${safeName}`;
      const { error: upErr } = await supabase.storage
        .from('order-note-quotes')
        .upload(storagePath, params.file, { upsert: false });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from('order-note-quotes').getPublicUrl(storagePath);

      const { data, error } = await supabase
        .from('weekly_order_note_quotes')
        .insert({
          note_id: params.noteId,
          item_id: params.itemId,
          file_name: params.file.name,
          file_url: pub.publicUrl,
          storage_path: storagePath,
          mime_type: params.file.type || null,
          file_size: params.file.size || null,
          supplier_name: params.supplierName?.trim() || null,
          quoted_amount: params.quotedAmount ?? null,
          uploaded_by: params.uploadedBy || null,
        })
        .select()
        .single();
      if (error) throw error;
      return data as WeeklyOrderNoteQuote;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useDeleteOrderNoteQuote() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (quote: { id: string; storage_path: string }) => {
      if (quote.storage_path) {
        await supabase.storage.from('order-note-quotes').remove([quote.storage_path]);
      }
      const { error } = await supabase.from('weekly_order_note_quotes').delete().eq('id', quote.id);
      if (error) throw error;
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useDecideOrderNoteItem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      noteId: string;
      noteCurrentStatus: string;
      itemId: string;
      requestedQty: number;
      requestedUnitPrice: number;
      decision: 'aprobado' | 'rechazado' | 'pendiente';
      approvedQty: number;
      approvedUnitPrice: number;
      purchaseNotes: string;
      decidedBy: string;
    }) => {
      const now = new Date().toISOString();
      const hasChanges =
        params.decision === 'aprobado' &&
        (Math.abs(params.approvedQty - params.requestedQty) > 0.0001 ||
          Math.abs(params.approvedUnitPrice - params.requestedUnitPrice) > 0.0001);

      const { error } = await supabase
        .from('weekly_order_note_items')
        .update({
          decision: params.decision,
          approved_qty: params.decision === 'rechazado' ? 0 : params.approvedQty,
          approved_unit_price: params.decision === 'rechazado' ? 0 : params.approvedUnitPrice,
          has_changes: hasChanges,
          purchase_notes: params.purchaseNotes.trim() || null,
          decided_by: params.decidedBy,
          decided_at: now,
          updated_at: now,
        })
        .eq('id', params.itemId);
      if (error) throw error;

      if (params.noteCurrentStatus === 'por_revisar') {
        await supabase
          .from('weekly_order_notes')
          .update({
            status: 'en_revision',
            reviewed_by: params.decidedBy,
            reviewed_at: now,
            updated_at: now,
          })
          .eq('id', params.noteId);
      }
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useApproveAllPendingNoteItems() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      noteId: string;
      noteCurrentStatus: string;
      pendingItems: WeeklyOrderNoteItem[];
      decidedBy: string;
    }) => {
      const now = new Date().toISOString();
      for (const it of params.pendingItems) {
        const qty = it.approved_qty ?? it.requested_qty;
        const price = it.approved_unit_price ?? it.requested_unit_price;
        const hasChanges =
          Math.abs(qty - it.requested_qty) > 0.0001 ||
          Math.abs(price - it.requested_unit_price) > 0.0001;
        const { error } = await supabase
          .from('weekly_order_note_items')
          .update({
            decision: 'aprobado',
            approved_qty: qty,
            approved_unit_price: price,
            has_changes: hasChanges,
            decided_by: params.decidedBy,
            decided_at: now,
            updated_at: now,
          })
          .eq('id', it.id);
        if (error) throw error;
      }

      if (params.noteCurrentStatus === 'por_revisar') {
        await supabase
          .from('weekly_order_notes')
          .update({
            status: 'en_revision',
            reviewed_by: params.decidedBy,
            reviewed_at: now,
            updated_at: now,
          })
          .eq('id', params.noteId);
      }
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useFinalizeOrderNoteReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      note: WeeklyOrderNote;
      reviewedBy: string;
    }) => {
      const items = params.note.items || [];
      const approvedItems = items.filter(i => i.decision === 'aprobado');
      const rejectedItems = items.filter(i => i.decision === 'rechazado');
      const now = new Date().toISOString();

      let finalStatus: WeeklyOrderNote['status'] = 'aprobada';
      if (approvedItems.length === 0) {
        finalStatus = 'devuelta';
      } else if (rejectedItems.length > 0) {
        finalStatus = 'parcial';
      }

      let generatedPoId = params.note.generated_po_id || null;

      if (approvedItems.length > 0 && !generatedPoId) {
        const poTotal = approvedItems.reduce(
          (sum, it) =>
            sum +
            (Number(it.approved_qty ?? it.requested_qty) || 0) *
              (Number(it.approved_unit_price ?? it.requested_unit_price) || 0),
          0
        );
        const poItems = approvedItems.map(it => {
          const q = Number(it.approved_qty ?? it.requested_qty) || 0;
          const p = Number(it.approved_unit_price ?? it.requested_unit_price) || 0;
          return {
            description: it.measure ? `${it.description} (${it.measure})` : it.description,
            quantity: q,
            unit: it.unit || 'u',
            unit_price: p,
            subtotal: q * p,
          };
        });
        const { data: poData, error: poErr } = await supabase
          .from('purchase_orders')
          .insert({
            tenant_id: ECAR_TENANT_ID,
            request_id: params.note.source_request_id || null,
            project_id: params.note.project_id || null,
            supplier_name: 'A Definir',
            po_number: `OC-${params.note.code}`,
            order_type: 'compra',
            status: 'borrador',
            approval_status: 'no_requerida',
            total_amount: poTotal,
            urgency: approvedItems.some(i => i.priority === 'urgente'),
            notes: `Generada automáticamente desde ${params.note.code} (${params.note.sector_label}). Solicitante: ${params.note.requester_name}.`,
            items: poItems,
          })
          .select('id')
          .single();
        if (poErr) throw poErr;
        generatedPoId = poData.id;
      }

      const { error } = await supabase
        .from('weekly_order_notes')
        .update({
          status: finalStatus,
          reviewed_by: params.reviewedBy,
          reviewed_at: now,
          closed_at: now,
          generated_po_id: generatedPoId,
          updated_at: now,
        })
        .eq('id', params.note.id);
      if (error) throw error;

      return { finalStatus, generatedPoId };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
    },
  });
}

export function useSaveOrderNotePODraft() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      noteId: string;
      deliveryDate: string | null;
      deliveryLocation: string;
      paymentCondition: string;
      supplierNotes: string;
      assignments: Array<{
        itemId: string;
        supplierId: string | null;
        supplierName: string;
      }>;
    }) => {
      const now = new Date().toISOString();
      const { error: noteErr } = await supabase
        .from('weekly_order_notes')
        .update({
          delivery_date: params.deliveryDate || null,
          delivery_location: params.deliveryLocation.trim() || null,
          payment_condition: params.paymentCondition.trim() || null,
          supplier_notes: params.supplierNotes.trim() || null,
          updated_at: now,
        })
        .eq('id', params.noteId);
      if (noteErr) throw noteErr;

      for (const a of params.assignments) {
        const { error: itErr } = await supabase
          .from('weekly_order_note_items')
          .update({
            assigned_supplier_id: a.supplierId || null,
            assigned_supplier_name: a.supplierName.trim() || null,
            updated_at: now,
          })
          .eq('id', a.itemId);
        if (itErr) throw itErr;
      }
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}

export function useEmitOrderNotePurchaseOrders() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      note: WeeklyOrderNote;
      deliveryDate: string;
      deliveryLocation: string;
      paymentCondition: string;
      supplierNotes: string;
      emittedBy: string;
      assignments: Array<{
        item: WeeklyOrderNoteItem;
        supplierId: string | null;
        supplierName: string;
      }>;
    }) => {
      const now = new Date().toISOString();
      const { note, assignments } = params;
      if (assignments.length === 0) {
        throw new Error('No hay ítems aprobados para emitir Órdenes de Compra.');
      }

      // 1. Clean up any legacy placeholder draft OC ("A Definir") attached to this note
      const placeholderIds = (note.purchase_orders || [])
        .filter(po => po.status === 'borrador' && (!po.supplier_id || po.supplier_name === 'A Definir'))
        .map(po => po.id);
      if (placeholderIds.length > 0) {
        await supabase.from('purchase_orders').delete().in('id', placeholderIds);
      }

      // 2. Group approved items by supplier (1 OC per distinct supplier)
      type SupplierGroup = {
        key: string;
        supplierId: string | null;
        supplierName: string;
        items: WeeklyOrderNoteItem[];
      };
      const groupsMap = new Map<string, SupplierGroup>();
      for (const a of assignments) {
        const cleanName = a.supplierName.trim();
        if (!cleanName) {
          throw new Error(`Falta asignar proveedor al ítem "${a.item.description}".`);
        }
        const key = a.supplierId ? `id:${a.supplierId}` : `name:${cleanName.toLowerCase()}`;
        const existing = groupsMap.get(key);
        if (existing) {
          existing.items.push(a.item);
        } else {
          groupsMap.set(key, {
            key,
            supplierId: a.supplierId || null,
            supplierName: cleanName,
            items: [a.item],
          });
        }
      }

      const groups = Array.from(groupsMap.values());
      const createdPOs: PurchaseOrder[] = [];
      const existingEmittedCount = (note.purchase_orders || []).filter(
        po => po.status !== 'borrador' && po.supplier_name !== 'A Definir'
      ).length;

      // 3. Create 1 emitted PurchaseOrder per supplier group & link items
      for (let idx = 0; idx < groups.length; idx++) {
        const g = groups[idx];
        const needsSuffix = existingEmittedCount > 0 || groups.length > 1;
        const suffix = needsSuffix
          ? `-${String.fromCharCode(65 + existingEmittedCount + idx)}`
          : '';
        const poNumber = `OC-${note.code}${suffix}`;

        const poItems = g.items.map(it => {
          const q = Number(it.approved_qty ?? it.requested_qty) || 0;
          const p = Number(it.approved_unit_price ?? it.requested_unit_price) || 0;
          return {
            description: it.measure ? `${it.description} (${it.measure})` : it.description,
            quantity: q,
            unit: it.unit || 'u',
            unit_price: p,
            subtotal: q * p,
          };
        });
        const poTotal = poItems.reduce((s, x) => s + x.subtotal, 0);
        const orderType: PurchaseOrder['order_type'] = g.items.every(i => i.item_type === 'servicio')
          ? 'servicio'
          : 'compra';

        const notesParts = [
          params.supplierNotes.trim(),
          `Origen: ${note.code} (${note.sector_label}) · Solicitante: ${note.requester_name}`,
        ].filter(Boolean);

        const { data: createdPo, error: poErr } = await supabase
          .from('purchase_orders')
          .insert({
            tenant_id: ECAR_TENANT_ID,
            weekly_order_note_id: note.id,
            request_id: note.source_request_id || null,
            project_id: note.project_id || null,
            supplier_id: g.supplierId,
            supplier_name: g.supplierName,
            po_number: poNumber,
            order_type: orderType,
            status: 'emitida',
            approval_status: 'aprobada',
            approved_by: params.emittedBy,
            approved_at: now,
            created_by: params.emittedBy,
            total_amount: poTotal,
            payment_condition: params.paymentCondition.trim() || 'Cuenta corriente 30 días',
            delivery_date: params.deliveryDate || null,
            delivery_location: params.deliveryLocation.trim() || note.destination || 'Pañol Central',
            urgency: g.items.some(i => i.priority === 'urgente'),
            notes: notesParts.join(' | '),
            items: poItems,
          })
          .select('*, project:projects(id, name), supplier:suppliers(id, name)')
          .single();
        if (poErr) throw poErr;

        createdPOs.push(createdPo as PurchaseOrder);

        // Link each item in this supplier group to its emitted OC
        const itemIds = g.items.map(i => i.id);
        const { error: linkErr } = await supabase
          .from('weekly_order_note_items')
          .update({
            assigned_supplier_id: g.supplierId,
            assigned_supplier_name: g.supplierName,
            purchase_order_id: createdPo.id,
            purchase_order_number: poNumber,
            updated_at: now,
          })
          .in('id', itemIds);
        if (linkErr) throw linkErr;
      }

      // 4. Update note status: if items remain pending or approved-without-OC, keep open as 'parcial'
      const emittedItemIdSet = new Set(assignments.map(a => a.item.id));
      const allItems = note.items || [];
      const rejectedCount = allItems.filter(i => i.decision === 'rechazado').length;
      const remainingUnresolvedCount = allItems.filter(i => {
        if (i.decision === 'pendiente') return true;
        if (i.decision === 'aprobado' && !i.purchase_order_id && !emittedItemIdSet.has(i.id)) return true;
        return false;
      }).length;
      const finalStatus: WeeklyOrderNote['status'] =
        remainingUnresolvedCount > 0 || rejectedCount > 0 ? 'parcial' : 'aprobada';

      const { error: updNoteErr } = await supabase
        .from('weekly_order_notes')
        .update({
          status: finalStatus,
          reviewed_by: params.emittedBy,
          reviewed_at: note.reviewed_at || now,
          closed_at: remainingUnresolvedCount > 0 ? null : now,
          generated_po_id: note.generated_po_id || createdPOs[0]?.id || null,
          delivery_date: params.deliveryDate || null,
          delivery_location: params.deliveryLocation.trim() || note.destination || 'Pañol Central',
          payment_condition: params.paymentCondition.trim() || 'Cuenta corriente 30 días',
          supplier_notes: params.supplierNotes.trim() || null,
          updated_at: now,
        })
        .eq('id', note.id);
      if (updNoteErr) throw updNoteErr;

      // 5. System coherence: if this note originated from a Pedido de Obra, advance it to 'ordered'
      if (note.source_request_id) {
        await supabase
          .from('purchase_requests')
          .update({ status: 'ordered' })
          .eq('id', note.source_request_id);
      }

      return { finalStatus, createdPOs };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
      qc.invalidateQueries({ queryKey: ['purchase_orders'] });
      qc.invalidateQueries({ queryKey: ['purchase_requests'] });
    },
  });
}

export function useUpdateOrderNoteItemNotes() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (params: {
      noteId: string;
      noteCurrentStatus: string;
      itemId: string;
      purchaseNotes: string;
      reviewedBy: string;
    }) => {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('weekly_order_note_items')
        .update({
          purchase_notes: params.purchaseNotes.trim() || null,
          updated_at: now,
        })
        .eq('id', params.itemId);
      if (error) throw error;

      if (params.noteCurrentStatus === 'por_revisar') {
        await supabase
          .from('weekly_order_notes')
          .update({
            status: 'en_revision',
            reviewed_by: params.reviewedBy,
            reviewed_at: now,
            updated_at: now,
          })
          .eq('id', params.noteId);
      }
      return true;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['weekly_order_notes'] });
    },
  });
}


