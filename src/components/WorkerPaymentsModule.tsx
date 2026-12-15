import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  HardHat, Search, Download, Users, Plus,
  ChevronDown, ChevronUp, Edit2, BarChart3,
  TableProperties, TrendingUp, Crown, Banknote,
  Check, Trash2, X, Calendar, ChevronRight, Copy, Zap, FileSpreadsheet
} from 'lucide-react';
import { exportEcarExcel } from '../lib/ecarExcelExport';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip } from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  useEmployees, useUpdateEmployee, useAllWorkerPaymentItems,
  useWeeklyPayments, useCreateWeeklyPayment, useDeleteWeeklyPayment,
  useWeeklyPaymentItems, useCreateWeeklyPaymentItem,
  useUpdateWeeklyPaymentItem, useDeleteWeeklyPaymentItem
} from '../hooks/useData';
import { useAuth } from '../contexts/AuthContext';
import { useModalStore } from '../store/useModalStore';
import { TableSkeleton } from './common/ClinicalSkeleton';

function formatARS(v: number) {
  if (v === undefined || v === null || isNaN(v)) return '$ 0';
  return `$ ${v.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

function formatCurrency(v: number | string | null | undefined): string {
  if (v === null || v === undefined || v === '') return '';
  const num = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^\d.,-]/g, '').replace(',', '.'));
  if (isNaN(num)) return String(v);
  return `$ ${num.toLocaleString('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

const MONTHS = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

// ═══════════════════════════════════════════════════════════════════
// METRICS PANEL
// ═══════════════════════════════════════════════════════════════════
const MetricsPanel: React.FC = () => {
  const { data: paymentItems = [], isLoading } = useAllWorkerPaymentItems();
  const { data: employees = [] } = useEmployees();

  const monthlyData = useMemo(() => {
    const map: Record<string, number> = {};
    paymentItems.forEach(item => {
      const date = item.payment?.payment_date || item.created_at;
      if (!date) return;
      const key = date.slice(0, 7);
      map[key] = (map[key] || 0) + Number(item.monto || 0);
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12)
      .map(([month, total]) => {
        const [y, m] = month.split('-');
        return { month, label: `${MONTHS[parseInt(m) - 1]} ${y.slice(2)}`, total };
      });
  }, [paymentItems]);

  const topWorkers = useMemo(() => {
    const map: Record<string, { name: string; total: number; count: number }> = {};
    paymentItems.forEach(item => {
      const name = (item.titular_cuenta || item.concepto || 'Sin nombre').toUpperCase();
      if (!map[name]) map[name] = { name, total: 0, count: 0 };
      map[name].total += Number(item.monto || 0);
      map[name].count += 1;
    });
    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 10);
  }, [paymentItems]);

  const totalPaid = paymentItems.reduce((s, i) => s + Number(i.monto || 0), 0);
  const totalPayments = paymentItems.length;

  if (isLoading) return <TableSkeleton rows={5} cols={4} />;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="light-card p-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Total Abonado (histórico)</p>
          <p className="text-xl font-black font-mono text-gray-800">{formatARS(totalPaid)}</p>
        </div>
        <div className="light-card p-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Pagos Realizados</p>
          <p className="text-xl font-black text-gray-800">{totalPayments}</p>
        </div>
        <div className="light-card p-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Trabajadores Activos</p>
          <p className="text-xl font-black text-emerald-700">{employees.filter(e => e.employment_status === 'active').length}</p>
        </div>
        <div className="light-card p-4">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Promedio por Pago</p>
          <p className="text-xl font-black font-mono text-gray-800">{totalPayments > 0 ? formatARS(totalPaid / totalPayments) : '—'}</p>
        </div>
      </div>

      <div className="light-card-flat p-5">
        <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2 mb-4">
          <TrendingUp size={16} className="text-ecar-blue" /> Evolución Mensual de Pagos a Trabajadores
        </h4>
        {monthlyData.length === 0 ? (
          <p className="text-center text-sm text-slate-400 py-8">Sin datos de pagos registrados aún.</p>
        ) : (
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis
                  tickFormatter={(v) => `$${(Number(v) / 1000000).toFixed(1)}M`}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <RechartsTooltip formatter={(v: any) => [formatARS(Number(v) || 0), 'Total Abonado']} />
                <Bar dataKey="total" fill="#0B2240" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="light-card p-5">
        <h4 className="font-bold text-sm text-gray-800 flex items-center gap-2 mb-4">
          <Crown size={16} className="text-amber-600" /> Top 10 Trabajadores — Mayor Monto Abonado
        </h4>
        {topWorkers.length === 0 ? (
          <p className="text-center text-sm text-gray-400 py-8">Sin datos.</p>
        ) : (
          <div className="space-y-2">
            {topWorkers.map((w, i) => {
              const pct = (w.total / (topWorkers[0]?.total || 1)) * 100;
              return (
                <div key={w.name} className="flex items-center gap-3">
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                    i === 0 ? 'bg-amber-500 text-white' : i === 1 ? 'bg-gray-300 text-gray-700' : i === 2 ? 'bg-amber-200 text-amber-800' : 'bg-gray-100 text-gray-500'
                  }`}>{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-bold text-gray-800 truncate">{w.name}</span>
                      <span className="text-xs font-mono font-bold text-gray-700 ml-2 shrink-0">{formatARS(w.total)}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div className="bg-gradient-to-r from-amber-500 to-amber-400 h-1.5 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="text-[9px] text-gray-400">{w.count} pagos</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// PAY WORKER MODAL
// ═══════════════════════════════════════════════════════════════════
const PayWorkerModal: React.FC<{
  paymentId: string;
  currentItemsCount: number;
  onClose: () => void;
  onSuccess: () => void;
}> = ({ paymentId, currentItemsCount, onClose, onSuccess }) => {
  const { data: employees = [] } = useEmployees();
  const createItem = useCreateWeeklyPaymentItem();

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [monto, setMonto] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredEmployees = employees.filter(emp =>
    emp.employment_status === 'active' && (!searchTerm ||
      (emp.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (emp.cuil || '').includes(searchTerm))
  );

  const selectedEmployee = employees.find(e => e.id === selectedEmployeeId);

  const handleSave = async () => {
    if (!selectedEmployee) return;
    const finalMonto = parseFloat(monto.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
    if (finalMonto <= 0) return;

    await createItem.mutateAsync({
      payment_id: paymentId,
      concepto: 'SUELDO TRABAJADORES',
      monto: finalMonto,
      alias_cbu: selectedEmployee.bank_alias_cbu || '',
      titular_cuenta: selectedEmployee.full_name || '',
      nro_factura: '',
      observaciones: observaciones.trim(),
      source_type: 'sueldos_obreros',
      orden: currentItemsCount,
    });
    onSuccess();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-5" onClick={e => e.stopPropagation()}>
        <div className="flex justify-between items-center border-b pb-3">
          <h4 className="font-bold text-lg text-gray-800 flex items-center gap-2"><Banknote size={20} className="text-amber-600" /> Registrar Pago a Trabajador</h4>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
        </div>

        <div className="space-y-4">
          <div className="relative" ref={dropdownRef}>
            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Buscar y Seleccionar Trabajador</label>
            <div className="relative">
              <Search size={16} className="absolute left-3 top-3 text-gray-400" />
              <input
                value={searchTerm}
                onChange={e => { setSearchTerm(e.target.value); setSelectedEmployeeId(''); setShowDropdown(true); }}
                onFocus={() => setShowDropdown(true)}
                placeholder="Nombre o CUIL..."
                className="w-full pl-9 pr-8 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-amber-200 transition-all"
              />
              <ChevronDown size={16} className="absolute right-3 top-3 text-gray-400 cursor-pointer" onClick={() => setShowDropdown(!showDropdown)} />
            </div>
            {showDropdown && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-100 rounded-xl shadow-xl max-h-60 overflow-y-auto">
                {filteredEmployees.length === 0 ? (
                  <div className="p-4 text-center text-sm text-gray-500">Sin resultados</div>
                ) : filteredEmployees.map(emp => (
                  <div
                    key={emp.id}
                    className="px-4 py-2.5 hover:bg-amber-50 cursor-pointer text-sm border-b border-gray-50 last:border-0 flex justify-between items-center"
                    onClick={() => { setSelectedEmployeeId(emp.id); setSearchTerm(emp.full_name || ''); setShowDropdown(false); setMonto(String(emp.retribucion_pactada || '')); }}
                  >
                    <div>
                      <span className="font-bold text-gray-800">{emp.full_name}</span>
                      {emp.cuil && <span className="ml-2 text-xs text-gray-500">({emp.cuil})</span>}
                    </div>
                    {emp.retribucion_pactada && <span className="text-xs font-mono text-amber-700 font-bold">{formatARS(Number(emp.retribucion_pactada))}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>

          {selectedEmployee && (
            <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 space-y-1">
              <p className="text-xs text-amber-800 font-bold">Datos Bancarios:</p>
              <p className="text-sm font-mono text-amber-900">{selectedEmployee.bank_alias_cbu || 'Sin CBU cargado'}</p>
              {selectedEmployee.retribucion_pactada && (
                <p className="text-xs text-amber-600">Monto referencia: {formatARS(Number(selectedEmployee.retribucion_pactada))}</p>
              )}
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Monto a Pagar</label>
            <input value={monto} onChange={e => setMonto(e.target.value)} placeholder="0.00"
              className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-amber-200 transition-all" />
          </div>

          <div>
            <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Observaciones</label>
            <input value={observaciones} onChange={e => setObservaciones(e.target.value)} placeholder="Ej: Adelanto, Quincena, Cancelación..."
              className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-amber-200 transition-all" />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <button onClick={onClose} className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl">Cancelar</button>
          <button onClick={handleSave} disabled={!selectedEmployeeId || !monto || createItem.isPending}
            className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center gap-2">
            {createItem.isPending ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Check size={16} />}
            Guardar Pago
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// PAYMENT MANAGEMENT TAB
// ═══════════════════════════════════════════════════════════════════
const PaymentManagementTab: React.FC = () => {
  const { profile } = useAuth();
  const { data: weeklyPayments = [], isLoading: loadingPayments } = useWeeklyPayments();
  const createPayment = useCreateWeeklyPayment();
  const deletePayment = useDeleteWeeklyPayment();

  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(null);
  const [showNewPayment, setShowNewPayment] = useState(false);
  const [hideEmptyWeeks, setHideEmptyWeeks] = useState(true);
  const [newDate, setNewDate] = useState(new Date().toISOString().slice(0, 10));
  const [newNotes, setNewNotes] = useState('');

  // Filter weekly payments to only show worker-related
  const workerPayments = useMemo(() => weeklyPayments, [weeklyPayments]);

  const handleCreatePayment = async () => {
    const result = await createPayment.mutateAsync({
      payment_date: newDate,
      responsible: (profile?.full_name || 'Sistema').toUpperCase(),
      notes: newNotes.trim() || 'Pago a trabajadores',
    });
    setSelectedPaymentId(result.id);
    setNewNotes('');
    setShowNewPayment(false);
  };

  if (selectedPaymentId) {
    const selectedPayment = weeklyPayments.find((p: any) => p.id === selectedPaymentId);
    return <PaymentDetailView paymentId={selectedPaymentId} payment={selectedPayment} onBack={() => setSelectedPaymentId(null)} />;
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer bg-white border border-slate-200 rounded-lg px-3 py-2">
          <input
            type="checkbox"
            checked={hideEmptyWeeks}
            onChange={(e) => setHideEmptyWeeks(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-ecar-blue focus:ring-ecar-blue"
          />
          <span>Ocultar planillas exclusivas de Pagos Semanales (0 Trab.)</span>
        </label>
        <button onClick={() => setShowNewPayment(true)} className="btn-primary text-xs py-2 px-3.5 cursor-pointer">
          <Plus size={15} /> Nueva Semana de Pago
        </button>
      </div>

      {/* New Payment Quick Form */}
      {showNewPayment && (
        <div className="light-card p-4 border-2 border-amber-200 bg-amber-50/30">
          <div className="flex flex-wrap items-end gap-4">
            <div className="w-48">
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Fecha de Pago</label>
              <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)}
                className="w-full px-4 py-2.5 border rounded-xl text-sm bg-white focus:ring-2 ring-amber-200" />
            </div>
            <div className="flex-1 min-w-[200px]">
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Empresa / Notas (Ej: ECAR SAS / REGALADO CARLOS A)</label>
              <input value={newNotes} onChange={e => setNewNotes(e.target.value)} placeholder="Ej: ECAR SAS"
                className="w-full px-4 py-2.5 border rounded-xl text-sm bg-white focus:ring-2 ring-amber-200" />
            </div>
            <button onClick={handleCreatePayment} disabled={createPayment.isPending}
              className="bg-amber-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-amber-700 disabled:opacity-50 transition-all">
              Crear
            </button>
            <button onClick={() => setShowNewPayment(false)} className="text-gray-400 hover:text-gray-600 px-3 py-2.5">
              <X size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Payment weeks list */}
      {loadingPayments ? (
        <div className="text-center py-16"><div className="w-8 h-8 border-3 border-gray-200 border-t-amber-600 rounded-full animate-spin mx-auto" /></div>
      ) : workerPayments.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Banknote size={48} className="mx-auto text-gray-300 mb-3" />
          <p className="font-bold text-gray-500">Sin semanas de pago registradas</p>
          <p className="text-xs mt-1">Creá una nueva semana de pago para comenzar.</p>
        </div>
      ) : (
        <div className="light-card overflow-hidden border border-gray-100">
          <table className="w-full text-sm data-table">
            <thead>
              <tr className="bg-slate-800 text-white">
                <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold">Fecha de Pago</th>
                <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold">Empresa / Notas</th>
                <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold">Responsable</th>
                <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold">Estado Trabajadores</th>
                <th className="px-3 py-2.5 text-right text-[10px] uppercase tracking-wider font-bold">Total Trabajadores</th>
                <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {workerPayments.map(p => (
                <PaymentWeekRow 
                  key={p.id} 
                  payment={p}
                  hideIfOtherOnly={hideEmptyWeeks}
                  onClick={() => setSelectedPaymentId(p.id)} 
                  onDeletePayment={async () => {
                    try {
                      await deletePayment.mutateAsync(p.id);
                      useModalStore.getState().showToast('Planilla eliminada', 'La planilla de pagos fue eliminada.');
                    } catch (err: any) {
                      useModalStore.getState().showAlert('Error', err?.message || 'No se pudo eliminar la planilla.');
                    }
                  }}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ─── Payment Week Row ───
const PaymentWeekRow: React.FC<{ payment: any; hideIfOtherOnly?: boolean; onClick: () => void; onDeletePayment: () => Promise<void> }> = ({ payment, hideIfOtherOnly = false, onClick, onDeletePayment }) => {
  const { data: items = [] } = useWeeklyPaymentItems(payment.id);
  const deleteItem = useDeleteWeeklyPaymentItem();
  const workerItems = items.filter((i: any) => i.source_type === 'sueldos_obreros');
  const otherItems = items.filter((i: any) => i.source_type !== 'sueldos_obreros');

  if (hideIfOtherOnly && workerItems.length === 0 && otherItems.length > 0) {
    return null;
  }
  const total = workerItems.reduce((s: number, i: any) => s + Number(i.monto || 0), 0);
  const pagados = workerItems.filter((i: any) => i.pagado).length;
  const d = new Date(payment.payment_date + 'T12:00:00');
  const dateLabel = d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short', year: 'numeric' });

  const handleSafeDelete = async () => {
    if (otherItems.length > 0) {
      if (workerItems.length === 0) {
        useModalStore.getState().showAlert(
          'Planilla con Pagos Semanales',
          `Esta planilla (${payment.notes || dateLabel}) tiene ${otherItems.length} pago(s) cargados en "Control de Pagos Semanales" y 0 trabajadores. Para no borrar esos pagos, eliminá o gestioná la planilla desde Control de Pagos Semanales.`
        );
        return;
      }
      const ok = await useModalStore.getState().showConfirm(
        'Vaciar Trabajadores de esta Semana',
        `Esta planilla (${payment.notes || dateLabel}) también tiene ${otherItems.length} pago(s) en "Control de Pagos Semanales". ¿Deseás eliminar únicamente los ${workerItems.length} pagos a trabajadores manteniendo intacta la planilla de Control de Pagos?`
      );
      if (ok) {
        for (const wi of workerItems) {
          await deleteItem.mutateAsync({ id: wi.id, payment_id: payment.id });
        }
        useModalStore.getState().showToast('Pagos eliminados', 'Se eliminaron los pagos a trabajadores de esta semana sin afectar Control de Pagos Semanales.');
      }
      return;
    }

    if (await useModalStore.getState().showConfirm('Confirmar Eliminación', '¿Seguro que deseás borrar esta semana de pagos de forma definitiva?')) {
      await onDeletePayment();
    }
  };

  return (
    <tr className="group hover:bg-amber-50/50 transition-colors cursor-pointer" onClick={onClick}>
      <td>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
            <Calendar size={14} className="text-amber-600" />
          </div>
          <span className="font-bold text-gray-800 text-sm">{dateLabel}</span>
        </div>
      </td>
      <td>
        <div className="flex items-center gap-2 flex-wrap">
          {payment.notes ? (
            <span className="px-2.5 py-1 rounded-lg bg-amber-100/80 text-amber-900 font-bold text-xs uppercase tracking-wide">
              {payment.notes}
            </span>
          ) : (
            <span className="text-xs text-gray-400">—</span>
          )}
          {otherItems.length > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-200" title="Ítems en Control de Pagos Semanales">
              +{otherItems.length} en Pagos Sem.
            </span>
          )}
        </div>
      </td>
      <td>
        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">{payment.responsible}</span>
      </td>
      <td>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-gray-800">{workerItems.length} Trab.</span>
          <span className="text-[10px] text-gray-500 uppercase">{pagados} Pagados</span>
        </div>
      </td>
      <td className="text-right">
        <span className="font-mono font-bold text-gray-900">{workerItems.length > 0 ? formatARS(total) : '—'}</span>
      </td>
      <td className="text-center">
        <div className="flex items-center justify-center gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
          <button onClick={(e) => { e.stopPropagation(); onClick(); }} className="p-2 rounded-lg bg-gray-50 hover:bg-amber-100 text-gray-400 hover:text-amber-600 transition-colors" title="Ver Detalles">
            <ChevronRight size={14} />
          </button>
          <button 
            onClick={async (e) => {
              e.stopPropagation();
              await handleSafeDelete();
            }}
            className="p-2 rounded-lg bg-gray-50 hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
            title="Eliminar"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
};

// ─── Bulk Grid Load Modal (Carga Rápida de Nómina en 1 Clic) ───
const BulkPayWorkersModal: React.FC<{
  paymentId: string;
  existingNames: Set<string>;
  currentItemsCount: number;
  onClose: () => void;
}> = ({ paymentId, existingNames, currentItemsCount, onClose }) => {
  const { data: employees = [] } = useEmployees();
  const createItem = useCreateWeeklyPaymentItem();
  const [filterQ, setFilterQ] = useState('');
  const [saving, setSaving] = useState(false);

  const candidates = useMemo(() => {
    return employees.filter(
      (e) =>
        e.employment_status === 'active' &&
        !existingNames.has((e.full_name || '').trim().toUpperCase())
    );
  }, [employees, existingNames]);

  const [amounts, setAmounts] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    employees.forEach((e) => {
      if (e.employment_status === 'active' && e.retribucion_pactada) {
        init[e.id] = String(e.retribucion_pactada);
      }
    });
    return init;
  });

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const visibleCandidates = useMemo(() => {
    const q = filterQ.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(
      (e) =>
        (e.full_name || '').toLowerCase().includes(q) ||
        (e.bank_alias_cbu || '').toLowerCase().includes(q)
    );
  }, [candidates, filterQ]);

  const toggleWorker = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkSave = async () => {
    const toInsert = candidates.filter((e) => {
      const val = parseFloat((amounts[e.id] || '').replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
      return selectedIds.has(e.id) && val > 0;
    });
    if (toInsert.length === 0) {
      useModalStore.getState().showAlert('Atención', 'Seleccioná al menos un trabajador con monto mayor a 0.');
      return;
    }

    setSaving(true);
    try {
      let idx = currentItemsCount;
      for (const emp of toInsert) {
        const montoNum = parseFloat((amounts[emp.id] || '').replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
        await createItem.mutateAsync({
          payment_id: paymentId,
          concepto: (emp.full_name || 'TRABAJADOR').toUpperCase(),
          titular_cuenta: (emp.full_name || '').toUpperCase(),
          alias_cbu: emp.bank_alias_cbu || '',
          monto: montoNum,
          observaciones: '',
          source_type: 'sueldos_obreros',
          source_id: emp.id,
          orden: idx++,
        });
      }
      useModalStore.getState().showToast('Nómina cargada', `Se registraron ${toInsert.length} trabajadores en la semana.`);
      onClose();
    } catch (err: any) {
      useModalStore.getState().showAlert('Error', err?.message || 'Error guardando la carga rápida.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[88vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h4 className="font-bold text-base text-slate-900 flex items-center gap-2">
              <Zap size={17} className="text-amber-500" /> Carga Rápida de Cuadrilla / Nómina
            </h4>
            <p className="text-xs text-slate-500">Marcá los trabajadores e ingresá o ajustá el monto directamente en la grilla.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={filterQ}
              onChange={(e) => setFilterQ(e.target.value)}
              placeholder="Filtrar trabajador..."
              className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-lg text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              if (selectedIds.size === visibleCandidates.length) {
                setSelectedIds(new Set());
              } else {
                setSelectedIds(new Set(visibleCandidates.map((c) => c.id)));
              }
            }}
            className="text-xs font-bold text-ecar-blue hover:underline cursor-pointer"
          >
            {selectedIds.size === visibleCandidates.length ? 'Deseleccionar todos' : `Seleccionar todos (${visibleCandidates.length})`}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <table className="data-table">
            <thead className="sticky-thead">
              <tr>
                <th className="w-10 text-center">Sel.</th>
                <th>Trabajador</th>
                <th>Alias / CBU</th>
                <th className="w-44 text-right">Monto a Pagar ($)</th>
              </tr>
            </thead>
            <tbody>
              {visibleCandidates.map((emp) => {
                const checked = selectedIds.has(emp.id);
                return (
                  <tr key={emp.id} className={checked ? 'bg-blue-50/40' : ''}>
                    <td className="text-center">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleWorker(emp.id)}
                        className="w-4 h-4 rounded border-slate-300 text-ecar-blue focus:ring-ecar-blue cursor-pointer"
                      />
                    </td>
                    <td className="font-bold text-xs text-slate-800 uppercase">{emp.full_name}</td>
                    <td className="font-mono text-xs text-slate-500">{emp.bank_alias_cbu || '—'}</td>
                    <td className="text-right">
                      <input
                        type="text"
                        value={amounts[emp.id] || ''}
                        onChange={(e) => {
                          const v = e.target.value;
                          setAmounts((prev) => ({ ...prev, [emp.id]: v }));
                          if (v && !checked) {
                            setSelectedIds((prev) => new Set(prev).add(emp.id));
                          }
                        }}
                        placeholder="0"
                        className="w-36 px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono text-right font-bold"
                      />
                    </td>
                  </tr>
                );
              })}
              {visibleCandidates.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center py-8 text-xs text-slate-400">
                    Todos los trabajadores activos ya están incluidos o no hay coincidencias.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-600">
            Seleccionados: <strong className="text-slate-900">{selectedIds.size}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="btn-secondary text-xs py-2 px-4 cursor-pointer">
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving || selectedIds.size === 0}
              onClick={handleBulkSave}
              className="btn-primary text-xs py-2 px-4 disabled:opacity-50 cursor-pointer"
            >
              <Check size={14} /> {saving ? 'Guardando...' : `Confirmar Carga (${selectedIds.size})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Payment Detail View ───
const PaymentDetailView: React.FC<{ paymentId: string; payment?: any; onBack: () => void }> = ({ paymentId, payment, onBack }) => {
  const { profile } = useAuth();
  const { data: items = [], isLoading } = useWeeklyPaymentItems(paymentId);
  const updateItem = useUpdateWeeklyPaymentItem();
  const deleteItem = useDeleteWeeklyPaymentItem();

  const [showPayModal, setShowPayModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);

  const workerItems = items.filter((i: any) => i.source_type === 'sueldos_obreros');
  const total = workerItems.reduce((s: number, i: any) => s + Number(i.monto || 0), 0);
  const pagados = workerItems.filter((i: any) => i.pagado).length;

  const togglePagado = (item: any) => {
    updateItem.mutate({ id: item.id, payment_id: paymentId, pagado: !item.pagado });
  };

  const handleDelete = async (item: any) => {
    if (await useModalStore.getState().showConfirm('Eliminar pago', `¿Eliminar pago de ${item.titular_cuenta}?`)) {
      deleteItem.mutate({ id: item.id, payment_id: paymentId });
    }
  };

  // Institutional ECAR PDF export
  const exportPDF = async () => {
    const doc = new jsPDF('p', 'pt', 'a4');

    // Logo loading
    try {
      const response = await fetch('/logoECAR.png');
      if (response.ok) {
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        doc.addImage(base64, 'PNG', 40, 30, 110, 38);
      }
    } catch (e) {
      console.warn("Logo fallback", e);
    }

    // Title & Header Text
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#0B2240');
    doc.setFontSize(14);
    doc.text('ORDEN DE PAGO Y TRANSFERENCIAS', 220, 45);
    doc.setFontSize(11);
    doc.text('NÓMINA SEMANAL DE TRABAJADORES', 220, 60);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor('#666666');
    doc.setFontSize(9);
    doc.text(`Cód. Documento: ORD-PAGO-WRK-${paymentId.slice(0, 8).toUpperCase()}`, 220, 75);
    doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString('es-AR')}`, 220, 87);
    doc.text(`Destinatario: Gustavo Regalado (Tesorería / Aprobación)`, 220, 99);

    // Decorative Horizontal Bar (ECAR Red & Blue)
    const barY = 112;
    doc.setFillColor('#D22027');
    doc.rect(40, barY, 140, 5, 'F');
    doc.setFillColor('#0B2240');
    doc.rect(180, barY, 375, 5, 'F');

    // Resumen / Summary Box
    doc.setFillColor('#F8FAFC');
    doc.setDrawColor('#CBD5E1');
    doc.roundedRect(40, 126, 515, 45, 5, 5, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor('#475569');
    doc.text('MONTO TOTAL A TRANSFERIR', 55, 142);
    doc.text('CANTIDAD OPERARIOS', 240, 142);
    doc.text('ESTADO NÓMINA', 410, 142);

    doc.setFontSize(12);
    doc.setTextColor('#0B2240');
    doc.text(formatARS(total), 55, 160);

    doc.setTextColor('#1E293B');
    doc.text(`${workerItems.length} Trabajadores`, 240, 160);

    const isAllPaid = pagados === workerItems.length && workerItems.length > 0;
    doc.setTextColor(isAllPaid ? '#16A34A' : '#D97706');
    doc.text(isAllPaid ? 'COMPLETADO' : `${pagados}/${workerItems.length} PAGADOS`, 410, 160);

    // Table Data
    const tableData = workerItems.map((item: any, idx: number) => [
      (idx + 1).toString(),
      (item.titular_cuenta || 'SIN NOMBRE').toUpperCase(),
      item.alias_cbu || 'SIN ALIAS/CBU',
      formatARS(Number(item.monto || 0)),
      item.pagado ? 'PAGADO' : 'PENDIENTE',
      item.observaciones || '-'
    ]);

    autoTable(doc, {
      startY: 185,
      head: [['N°', 'Trabajador / Operario', 'Alias / CBU Bancario', 'Monto a Transferir', 'Estado', 'Observaciones']],
      body: tableData,
      theme: 'grid',
      headStyles: {
        fillColor: [11, 34, 64],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
        halign: 'center'
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [30, 41, 59]
      },
      columnStyles: {
        0: { halign: 'center', cellWidth: 25 },
        1: { fontStyle: 'bold', cellWidth: 140 },
        2: { cellWidth: 135 },
        3: { halign: 'right', fontStyle: 'bold', cellWidth: 95 },
        4: { halign: 'center', cellWidth: 60 },
        5: { cellWidth: 60 }
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          if (data.cell.raw === 'PAGADO') {
            data.cell.styles.textColor = [22, 163, 74];
            data.cell.styles.fontStyle = 'bold';
          } else {
            data.cell.styles.textColor = [220, 38, 38];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      }
    });

    const finalY = (doc as any).lastAutoTable?.finalY || 350;

    // Signature Area at bottom
    const signY = Math.max(finalY + 45, 680);
    doc.setLineWidth(0.5);
    doc.setDrawColor('#94A3B8');

    doc.line(70, signY, 220, signY);
    doc.line(335, signY, 485, signY);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor('#334155');
    const elaboradorText = profile?.full_name ? `Elaboró / ${profile.full_name}` : 'Elaboró / Administración';
    doc.text(elaboradorText, 145, signY + 12, { align: 'center' });
    doc.text('Aprobó / Gustavo Regalado', 410, signY + 12, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor('#94A3B8');
    doc.text('ECAR ERP — Sistema de Gestión Institucional · Documento para procesamiento de pagos', 297, 810, { align: 'center' });

    doc.save(`Orden_Pago_Trabajadores_${paymentId.slice(0, 8)}.pdf`);
  };

  const [statusFilter, setStatusFilter] = useState<'all' | 'pendientes' | 'pagados'>('all');
  const [workerSearch, setWorkerSearch] = useState('');

  const visibleWorkerItems = useMemo(() => {
    const q = workerSearch.trim().toLowerCase();
    return workerItems.filter((it: any) => {
      if (statusFilter === 'pendientes' && it.pagado) return false;
      if (statusFilter === 'pagados' && !it.pagado) return false;
      if (!q) return true;
      return `${it.titular_cuenta || ''} ${it.alias_cbu || ''} ${it.observaciones || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [workerItems, statusFilter, workerSearch]);

  const handleExportExcel = () => {
    const rows = visibleWorkerItems.map((it: any, idx: number) => ({
      n: idx + 1,
      trabajador: (it.titular_cuenta || 'SIN NOMBRE').toUpperCase(),
      alias_cbu: it.alias_cbu || '—',
      monto: Number(it.monto) || 0,
      estado: it.pagado ? 'PAGADO' : 'PENDIENTE',
      observaciones: it.observaciones || '—',
    }));
    void exportEcarExcel({
      fileName: `Pago_Trabajadores_ECAR_${payment?.payment_date || paymentId.slice(0, 8)}.xlsx`,
      sheetName: 'Pago Trabajadores',
      title: `Pago a Trabajadores — Semana ${payment?.payment_date || ''}`,
      subtitle: `Responsable: ${payment?.responsible || 'N/A'} · ${rows.length} operarios`,
      columns: [
        { header: 'N°', key: 'n', width: 8, align: 'center' },
        { header: 'Trabajador / Operario', key: 'trabajador', width: 32 },
        { header: 'Alias / CBU', key: 'alias_cbu', width: 28 },
        { header: 'Monto a Transferir ($)', key: 'monto', width: 20, numFmt: '$ #,##0.00' },
        { header: 'Estado', key: 'estado', width: 13, align: 'center' },
        { header: 'Observación', key: 'observaciones', width: 30 },
      ],
      rows,
      totalsRow: {
        trabajador: 'TOTAL A TRANSFERIR',
        monto: visibleWorkerItems.reduce((s: number, it: any) => s + Number(it.monto || 0), 0),
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button onClick={onBack} className="flex items-center gap-2 text-sm font-bold text-gray-600 hover:text-gray-800 transition-colors bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-xl">
            <ChevronDown size={16} className="rotate-90" /> Volver a semanas
          </button>
          {payment && (
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-gray-800">
                  Semana del {new Date(payment.payment_date + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' })}
                </h3>
                {payment.notes && (
                  <span className="px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 text-xs font-black uppercase">
                    {payment.notes}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-500">Responsable: {payment.responsible || 'N/A'}</p>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={visibleWorkerItems.length === 0}
            className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <FileSpreadsheet size={14} /> Excel
          </button>
          <button onClick={exportPDF} className="btn-secondary text-xs py-2 px-3 flex items-center gap-1.5 cursor-pointer">
            <Download size={14} /> PDF
          </button>
          <button
            type="button"
            onClick={() => setShowBulkModal(true)}
            className="px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
          >
            <Zap size={14} /> Carga Rápida Grilla
          </button>
          <button onClick={() => setShowPayModal(true)} className="btn-primary text-xs py-2 px-3.5 cursor-pointer">
            <Plus size={15} /> Agregar Individual
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="light-card p-3">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Total a Pagar</p>
          <p className="text-lg font-black font-mono text-gray-800">{formatARS(total)}</p>
        </div>
        <div className="light-card p-3">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Pagados</p>
          <p className="text-lg font-black text-emerald-700">{pagados} <span className="text-sm text-gray-400">/ {workerItems.length}</span></p>
        </div>
        <div className="light-card p-3">
          <p className="text-[10px] font-bold text-gray-400 uppercase">Pendientes</p>
          <p className="text-lg font-black text-red-600">{workerItems.length - pagados}</p>
        </div>
      </div>

      {/* Quick filter bar */}
      {workerItems.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-0.5 text-xs">
            {([
              { id: 'all', label: `Todos (${workerItems.length})` },
              { id: 'pendientes', label: `Pendientes (${workerItems.length - pagados})` },
              { id: 'pagados', label: `Pagados (${pagados})` },
            ] as const).map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors ${
                  statusFilter === f.id ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={workerSearch}
              onChange={e => setWorkerSearch(e.target.value)}
              placeholder="Buscar trabajador o alias..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 w-56 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
            />
          </div>
        </div>
      )}

      {/* Items Table */}
      <div className="light-card overflow-hidden">
        {isLoading ? (
          <div className="text-center py-16"><div className="w-8 h-8 border-3 border-gray-200 border-t-amber-600 rounded-full animate-spin mx-auto" /></div>
        ) : workerItems.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <Users size={48} className="mx-auto text-gray-300 mb-3" />
            <p className="font-bold text-gray-500">Sin pagos registrados en esta semana</p>
            <p className="text-xs mt-1">Usá "Agregar Trabajador" para registrar un pago.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-800 text-white">
                  <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold w-12">N°</th>
                  <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold">Trabajador</th>
                  <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold">Alias / CBU</th>
                  <th className="px-3 py-2.5 text-right text-[10px] uppercase tracking-wider font-bold">Monto</th>
                  <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold">Estado</th>
                  <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold">Observación</th>
                  <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold w-20">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibleWorkerItems.map((item: any, i: number) => (
                  <tr key={item.id} className={`border-b border-gray-100 hover:bg-gray-50 transition-colors ${item.pagado ? 'bg-emerald-50/30' : ''}`}>
                    <td className="px-3 py-2.5 text-center text-xs text-gray-500 font-mono">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center text-amber-800 text-[10px] font-bold shrink-0">
                          {(item.titular_cuenta || '?').charAt(0)}
                        </div>
                        <span className="font-bold text-xs text-gray-800 uppercase">{item.titular_cuenta}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-center text-xs text-slate-700 font-mono">
                      {item.alias_cbu ? (
                        <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-2 py-0.5 rounded-md">
                          <span className="select-all">{item.alias_cbu}</span>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard.writeText(item.alias_cbu);
                              useModalStore.getState().showToast('Alias / CBU copiado', item.alias_cbu);
                            }}
                            className="text-slate-400 hover:text-ecar-blue cursor-pointer"
                            title="Copiar Alias / CBU"
                          >
                            <Copy size={12} />
                          </button>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold font-mono text-gray-800">{formatARS(Number(item.monto || 0))}</td>
                    <td className="px-3 py-2.5 text-center">
                      <button onClick={() => togglePagado(item)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full cursor-pointer transition-all ${
                          item.pagado ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200' : 'bg-red-100 text-red-700 hover:bg-red-200'
                        }`}>
                        {item.pagado ? '✓ Pagado' : 'Pendiente'}
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-gray-500">{item.observaciones || '—'}</td>
                    <td className="px-3 py-2.5 text-center">
                      <button onClick={() => handleDelete(item)} className="text-gray-300 hover:text-red-500 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                <tr className="bg-slate-800 text-white font-bold">
                  <td className="px-3 py-3" colSpan={3}>
                    <span className="text-sm uppercase">Total</span>
                    <span className="text-xs text-slate-400 ml-2">({workerItems.length} trabajadores)</span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-black text-sm">{formatARS(total)}</td>
                  <td className="px-3 py-3 text-center text-xs">
                    <span className="text-emerald-400">{pagados}</span>
                    <span className="text-slate-500"> / </span>
                    <span className="text-slate-300">{workerItems.length}</span>
                  </td>
                  <td colSpan={2}></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showPayModal && (
        <PayWorkerModal
          paymentId={paymentId}
          currentItemsCount={workerItems.length}
          onClose={() => setShowPayModal(false)}
          onSuccess={() => setShowPayModal(false)}
        />
      )}

      {showBulkModal && (
        <BulkPayWorkersModal
          paymentId={paymentId}
          existingNames={new Set(workerItems.map((w: any) => String(w.titular_cuenta || w.concepto || '').trim().toUpperCase()))}
          currentItemsCount={workerItems.length}
          onClose={() => setShowBulkModal(false)}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// INLINE EDITABLE CELL
// ═══════════════════════════════════════════════════════════════════
const EditableCell: React.FC<{
  value: string; field: string; employeeId: string; updateEmployee: any; className?: string; isMono?: boolean; displayValue?: string;
}> = ({ value, field, employeeId, updateEmployee, className = '', isMono = false, displayValue }) => {
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(value || '');

  const handleSave = () => {
    if (editValue !== (value || '')) updateEmployee.mutate({ id: employeeId, [field]: editValue || null });
    setEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') { setEditValue(value || ''); setEditing(false); }
  };

  if (editing) {
    return (
      <div className="flex items-center gap-1">
        <input value={editValue} onChange={e => setEditValue(e.target.value)} onKeyDown={handleKeyDown} onBlur={handleSave} autoFocus
          className={`w-full px-2 py-1 border border-amber-300 rounded-lg text-xs bg-amber-50 focus:ring-2 ring-amber-200 ${isMono ? 'font-mono' : ''}`} />
      </div>
    );
  }

  const textToDisplay = displayValue !== undefined ? displayValue : (value || '');

  return (
    <div className={`group/cell cursor-pointer hover:bg-amber-50 rounded px-1 py-0.5 transition-colors flex items-center gap-1 ${className}`}
      onClick={() => { setEditValue(value || ''); setEditing(true); }} title="Clic para editar">
      <span className={`${isMono ? 'font-mono' : ''} ${!textToDisplay ? 'text-gray-300 italic' : ''}`}>{textToDisplay || 'Sin dato'}</span>
      <Edit2 size={10} className="text-gray-300 opacity-0 group-hover/cell:opacity-100 transition-opacity shrink-0" />
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════
export const WorkerPaymentsModule: React.FC = () => {
  const { data: employees = [], isLoading } = useEmployees();
  const updateEmployee = useUpdateEmployee();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'terminated'>('all');
  const [sortField, setSortField] = useState<'name' | 'monto'>('name');
  const [sortAsc, setSortAsc] = useState(true);
  const [activeTab, setActiveTab] = useState<'tabla' | 'pagos' | 'metricas'>('tabla');

  const filtered = useMemo(() => {
    let list = employees.filter(emp => {
      if (statusFilter !== 'all' && emp.employment_status !== statusFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return (emp.full_name || '').toLowerCase().includes(q) || (emp.cuil || '').includes(q) || (emp.bank_alias_cbu || '').toLowerCase().includes(q);
      }
      return true;
    });
    list.sort((a, b) => {
      if (sortField === 'name') { const cmp = (a.full_name || '').localeCompare(b.full_name || ''); return sortAsc ? cmp : -cmp; }
      const cmp = (Number(a.retribucion_pactada) || 0) - (Number(b.retribucion_pactada) || 0);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [employees, search, statusFilter, sortField, sortAsc]);

  const totalMonto = filtered.reduce((s, e) => s + (Number(e.retribucion_pactada) || 0), 0);

  const toggleSort = (field: 'name' | 'monto') => {
    if (sortField === field) setSortAsc(!sortAsc);
    else { setSortField(field); setSortAsc(true); }
  };

  const SortIcon = ({ field }: { field: 'name' | 'monto' }) => {
    if (sortField !== field) return <ChevronDown size={12} className="text-white/40" />;
    return sortAsc ? <ChevronUp size={12} className="text-white" /> : <ChevronDown size={12} className="text-white" />;
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'active': return { text: 'Activo', cls: 'bg-emerald-100 text-emerald-700' };
      case 'suspended': return { text: 'Suspendido', cls: 'bg-amber-100 text-amber-700' };
      case 'terminated': return { text: 'Desvinculado', cls: 'bg-red-100 text-red-700' };
      default: return { text: status, cls: 'bg-gray-100 text-gray-600' };
    }
  };

  const exportPDF = () => {
    let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Maestro de Trabajadores</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; font-size: 11px; padding: 30px; }
      h1 { text-align: center; font-size: 18px; margin-bottom: 20px; text-decoration: underline; }
      table { width: 100%; border-collapse: collapse; }
      th, td { border: 1px solid #333; padding: 5px 8px; }
      th { background: #1a365d; color: white; text-align: center; font-size: 10px; text-transform: uppercase; }
      td { font-size: 10px; }
      .right { text-align: right; } .center { text-align: center; } .bold { font-weight: bold; }
      .total-row td { background: #e2e8f0; font-weight: bold; font-size: 11px; }
    </style></head><body>
    <h1>MAESTRO DE TRABAJADORES — DATOS BANCARIOS</h1><table><thead><tr>
      <th>N°</th><th>Apellido y Nombre</th><th>Alias / CBU</th><th>Titular</th><th>Monto Ref.</th><th>Estado</th><th>Obs.</th>
    </tr></thead><tbody>`;
    filtered.forEach((emp, i) => {
      const st = statusLabel(emp.employment_status);
      html += `<tr><td class="center">${i + 1}</td><td class="bold">${(emp.full_name || '').toUpperCase()}</td><td class="center">${emp.bank_alias_cbu || ''}</td><td class="center">${(emp.full_name || '').toUpperCase()}</td><td class="right bold">${Number(emp.retribucion_pactada) ? formatARS(Number(emp.retribucion_pactada)) : ''}</td><td class="center">${st.text}</td><td>${emp.observations || ''}</td></tr>`;
    });
    html += `<tr class="total-row"><td colspan="4">TOTAL</td><td class="right">${formatARS(totalMonto)}</td><td colspan="2"></td></tr></tbody></table></body></html>`;
    const w = window.open('', '_blank');
    if (w) { w.document.write(html); w.document.close(); setTimeout(() => w.print(), 500); }
  };

  return (
    <div className="space-y-5">
      {/* Cabecera Clínica Compacta con Tabs Integrados */}
      <div className="clinical-module-header flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <HardHat size={20} className="text-ecar-blue" /> Pagos a Trabajadores
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">
            Maestro bancario sincronizado con RRHH, carga rápida semanal en grilla y métricas
          </p>
        </div>

        <div className="flex gap-1 bg-slate-100 rounded-lg p-1 border border-slate-200 self-start md:self-auto">
          <button onClick={() => setActiveTab('tabla')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${activeTab === 'tabla' ? 'bg-white text-ecar-blue shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            <TableProperties size={14} /> Maestro
          </button>
          <button onClick={() => setActiveTab('pagos')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${activeTab === 'pagos' ? 'bg-white text-ecar-blue shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            <Banknote size={14} /> Gestión de Pagos
          </button>
          <button onClick={() => setActiveTab('metricas')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${activeTab === 'metricas' ? 'bg-white text-ecar-blue shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}>
            <BarChart3 size={14} /> Métricas
          </button>
        </div>
      </div>

      {activeTab === 'metricas' ? <MetricsPanel /> : activeTab === 'pagos' ? <PaymentManagementTab /> : (
        <>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[220px] relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Buscar por nombre, CUIL o alias..."
                className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-amber-200 transition-all" />
            </div>
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}
              className="px-4 py-2.5 border border-gray-200 rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-amber-200 transition-all font-medium">
              <option value="all">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="suspended">Suspendidos</option>
              <option value="terminated">Desvinculados</option>
            </select>
            <button onClick={exportPDF} className="bg-gray-800 text-white px-4 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-gray-900 shadow-md transition-all">
              <Download size={14} /> Exportar PDF
            </button>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-800">
            <div className="flex items-center gap-2">
              <Edit2 size={13} className="shrink-0" />
              <span><strong>Edición inline:</strong> Hacé clic en cualquier celda de Alias/CBU, Monto u Observación para editar.</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-amber-900 bg-amber-100/70 px-2.5 py-1 rounded-md border border-amber-200 shrink-0">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Sincronizado en tiempo real con RRHH / Legajos
            </div>
          </div>

          {/* Table */}
          <div className="light-card overflow-hidden">
            {isLoading ? (
              <div className="text-center py-16"><div className="w-8 h-8 border-3 border-gray-200 border-t-amber-600 rounded-full animate-spin mx-auto" /></div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <Users size={48} className="mx-auto text-gray-300 mb-3" />
                <p className="font-bold text-gray-500">Sin resultados</p>
                <p className="text-xs mt-1">Probá ajustando los filtros de búsqueda.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-800 text-white">
                      <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold w-12">N°</th>
                      <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold cursor-pointer select-none hover:bg-slate-700 transition-colors" onClick={() => toggleSort('name')}>
                        <span className="flex items-center gap-1">Apellido y Nombre <SortIcon field="name" /></span>
                      </th>
                      <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold">Alias / CBU</th>
                      <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold">Titular Cuenta</th>
                      <th className="px-3 py-2.5 text-right text-[10px] uppercase tracking-wider font-bold cursor-pointer select-none hover:bg-slate-700 transition-colors" onClick={() => toggleSort('monto')}>
                        <span className="flex items-center justify-end gap-1">Monto Referencia <SortIcon field="monto" /></span>
                      </th>
                      <th className="px-3 py-2.5 text-center text-[10px] uppercase tracking-wider font-bold">Estado</th>
                      <th className="px-3 py-2.5 text-left text-[10px] uppercase tracking-wider font-bold">Observación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((emp, i) => {
                      const st = statusLabel(emp.employment_status);
                      return (
                        <tr key={emp.id} className={`hover:bg-gray-50 transition-colors border-b border-gray-100 ${emp.employment_status !== 'active' ? 'opacity-60' : ''}`}>
                          <td className="px-3 py-2.5 text-center text-xs text-gray-500 font-mono">{i + 1}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-100 to-amber-200 flex items-center justify-center text-amber-800 text-[10px] font-bold shrink-0 ring-1 ring-amber-200/60">
                                {(emp.full_name || '?').charAt(0)}
                              </div>
                              <div>
                                <span className="font-bold text-xs text-gray-800 uppercase">{emp.full_name}</span>
                                {emp.cuil && <p className="text-[10px] text-gray-400 font-mono">{emp.cuil}</p>}
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-center text-xs text-gray-700">
                            <EditableCell value={emp.bank_alias_cbu || ''} field="bank_alias_cbu" employeeId={emp.id} updateEmployee={updateEmployee} isMono />
                          </td>
                          <td className="px-3 py-2.5 text-center text-xs text-gray-600 uppercase">{emp.full_name}</td>
                          <td className="px-3 py-2.5 text-right text-gray-900">
                            <EditableCell
                              value={emp.retribucion_pactada ? String(emp.retribucion_pactada) : ''}
                              displayValue={emp.retribucion_pactada ? formatCurrency(emp.retribucion_pactada) : ''}
                              field="retribucion_pactada"
                              employeeId={emp.id}
                              updateEmployee={updateEmployee}
                              isMono
                              className="justify-end font-bold text-gray-900"
                            />
                          </td>
                          <td className="px-3 py-2.5 text-center">
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${st.cls}`}>{st.text}</span>
                          </td>
                          <td className="px-3 py-2.5 text-xs text-gray-500 max-w-[200px]">
                            <EditableCell value={emp.observations || ''} field="observations" employeeId={emp.id} updateEmployee={updateEmployee} />
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-slate-800 text-white font-bold">
                      <td className="px-3 py-3" colSpan={4}>
                        <span className="text-sm uppercase">Total</span>
                        <span className="text-xs text-slate-400 ml-2">({filtered.length} trabajadores)</span>
                      </td>
                      <td className="px-3 py-3 text-right font-mono font-black text-sm">{formatARS(totalMonto)}</td>
                      <td colSpan={2}></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
