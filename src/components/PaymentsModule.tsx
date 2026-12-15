import React, { useState, useMemo } from 'react';
import {
  Banknote, Plus, X, Save, Trash2, Check, Download, Calendar,
  Edit2, ChevronRight, ArrowLeft, Building2, Copy, FileSpreadsheet, Search
} from 'lucide-react';
import { exportEcarExcel } from '../lib/ecarExcelExport';
import {
  useWeeklyPayments, useCreateWeeklyPayment, useDeleteWeeklyPayment,
  useWeeklyPaymentItems, useCreateWeeklyPaymentItem, useUpdateWeeklyPaymentItem, useDeleteWeeklyPaymentItem,
  useGastosItems, useGastosRegistrosByRange,
} from '../hooks/useData';
import { useAuth } from '../contexts/AuthContext';
import { useModalStore } from '../store/useModalStore';
import { TableSkeleton } from './common/ClinicalSkeleton';


function formatARS(v: number) {
  return `$ ${v.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ─── Payment Detail View ───
const PaymentDetail: React.FC<{ payment: any; onBack: () => void }> = ({ payment, onBack }) => {
  const { data: rawItems = [], isLoading } = useWeeklyPaymentItems(payment.id);
  
  const items = useMemo(() => {
    return rawItems.filter(item => item.source_type !== 'sueldos_obreros');
  }, [rawItems]);

  const workerItemsCount = useMemo(() => {
    return rawItems.filter(item => item.source_type === 'sueldos_obreros').length;
  }, [rawItems]);

  const createItem = useCreateWeeklyPaymentItem();
  const updateItem = useUpdateWeeklyPaymentItem();
  const deleteItem = useDeleteWeeklyPaymentItem();

  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ concepto: '', monto: '', alias_cbu: '', titular_cuenta: '', nro_factura: '', observaciones: '' });
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<any>({});
  const [statusFilter, setStatusFilter] = useState<'all' | 'pendientes' | 'pagados'>('all');
  const [itemSearch, setItemSearch] = useState('');
  
  // Import from gastos operativos
  const periodo = payment.payment_date?.slice(0, 7); // YYYY-MM
  const { data: gastosItems = [] } = useGastosItems();
  const { data: gastosRegs = [] } = useGastosRegistrosByRange(periodo ? [periodo] : []);
  const [showImport, setShowImport] = useState(false);
  const [importGasto, setImportGasto] = useState<any>(null);
  const [importMonto, setImportMonto] = useState('');

  const pendingGastos = useMemo(() => {
    const existingSources = new Set(items.filter(i => i.source_type === 'gastos_operativos').map(i => i.source_id));
    return gastosRegs
      .filter(r => {
        const pendiente = Number(r.monto) - Number(r.monto_pagado || 0);
        return pendiente > 0 && !existingSources.has(r.id);
      })
      .map(r => {
        const item = gastosItems.find(gi => gi.id === r.item_id);
        const pendiente = Number(r.monto) - Number(r.monto_pagado || 0);
        return { ...r, item_desc: item?.descripcion || 'Gasto', alias_cbu: (item as any)?.alias_cbu || '', titular_cuenta: (item as any)?.titular_cuenta || '', pendiente };
      });
  }, [gastosRegs, gastosItems, items]);

  const total = items.reduce((s, i) => s + Number(i.monto || 0), 0);
  const totalResto = items.reduce((s, i) => s + Number(i.resto || 0), 0);
  const pagados = items.filter(i => i.pagado).length;

  const visibleItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter(it => {
      if (statusFilter === 'pendientes' && it.pagado) return false;
      if (statusFilter === 'pagados' && !it.pagado) return false;
      if (!q) return true;
      return `${it.concepto || ''} ${it.titular_cuenta || ''} ${it.alias_cbu || ''} ${it.nro_factura || ''} ${it.observaciones || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [items, statusFilter, itemSearch]);

  const handleExportExcel = () => {
    const rows = visibleItems.map(item => ({
      concepto: item.concepto || '',
      monto: Number(item.monto) || 0,
      alias_cbu: item.alias_cbu || '',
      titular: item.titular_cuenta || '',
      factura: item.nro_factura || '',
      resto: Number(item.resto) || 0,
      estado: item.pagado ? (Number(item.resto) > 0 ? 'PARCIAL' : 'PAGADO') : 'PENDIENTE',
      observaciones: item.observaciones || '',
    }));
    void exportEcarExcel({
      fileName: `Pagos_Semanales_ECAR_${payment.payment_date || new Date().toISOString().slice(0, 10)}.xlsx`,
      sheetName: 'Pagos Semanales',
      title: `Control de Pagos Semanales — ${payment.payment_date || ''}`,
      subtitle: `Responsable: ${payment.responsible || 'N/A'} · ${rows.length} ítems`,
      columns: [
        { header: 'Empresa / Concepto', key: 'concepto', width: 32 },
        { header: 'Monto ($)', key: 'monto', width: 18, numFmt: '$ #,##0.00' },
        { header: 'Alias / CBU', key: 'alias_cbu', width: 28 },
        { header: 'Titular Cuenta', key: 'titular', width: 26 },
        { header: 'Factura / Período', key: 'factura', width: 18 },
        { header: 'Resto ($)', key: 'resto', width: 16, numFmt: '$ #,##0.00' },
        { header: 'Estado', key: 'estado', width: 13, align: 'center' },
        { header: 'Observaciones', key: 'observaciones', width: 30 },
      ],
      rows,
      totalsRow: {
        concepto: 'TOTALES',
        monto: visibleItems.reduce((s, i) => s + Number(i.monto || 0), 0),
        resto: visibleItems.reduce((s, i) => s + Number(i.resto || 0), 0),
      },
    });
  };
  
  const handleAdd = async (keepOpen = false) => {
    const monto = parseFloat(form.monto.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
    if (!form.concepto.trim() || monto <= 0) return;
    try {
      await createItem.mutateAsync({
        payment_id: payment.id,
        concepto: form.concepto.trim().toUpperCase(),
        monto,
        alias_cbu: form.alias_cbu,
        titular_cuenta: form.titular_cuenta,
        nro_factura: form.nro_factura,
        observaciones: form.observaciones,
        source_type: 'manual',
        orden: items.length,
      });
      setForm({ concepto: '', monto: '', alias_cbu: '', titular_cuenta: '', nro_factura: '', observaciones: '' });
      if (keepOpen) {
        useModalStore.getState().showToast('Pago agregado', 'Podés cargar el siguiente pago.');
      } else {
        setShowAdd(false);
      }
    } catch (err: any) {
      useModalStore.getState().showAlert('Error', err?.message || 'No se pudo guardar el pago.');
    }
  };

  const handleImport = (gasto: any) => {
    setImportGasto(gasto);
    setImportMonto(gasto.pendiente.toString());
  };

  const confirmImport = async () => {
    if (!importGasto) return;
    const finalMonto = parseFloat(importMonto.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
    if (finalMonto <= 0) return;

    try {
      await createItem.mutateAsync({
        payment_id: payment.id,
        concepto: importGasto.item_desc,
        monto: finalMonto,
        alias_cbu: importGasto.alias_cbu,
        titular_cuenta: importGasto.titular_cuenta,
        nro_factura: importGasto.nro_factura || '',
        observaciones: '',
        source_type: 'gastos_operativos',
        source_id: importGasto.id,
        orden: items.length,
      });
      setImportGasto(null);
      setImportMonto('');
    } catch (err: any) {
      useModalStore.getState().showAlert('Error', err?.message || 'No se pudo importar el gasto.');
    }
  };

  const handleTogglePagado = async (item: any) => {
    try {
      await updateItem.mutateAsync({ id: item.id, payment_id: payment.id, pagado: !item.pagado });
    } catch (err: any) {
      useModalStore.getState().showAlert('Error', err?.message || 'No se pudo actualizar el estado.');
    }
  };

  const startEdit = (item: any) => {
    setEditId(item.id);
    setEditForm({
      concepto: item.concepto, monto: String(item.monto),
      alias_cbu: item.alias_cbu || '', titular_cuenta: item.titular_cuenta || '',
      nro_factura: item.nro_factura || '', observaciones: item.observaciones || '', resto: String(item.resto || 0),
    });
  };

  const handleSaveEdit = async () => {
    if (!editId) return;
    const monto = parseFloat(editForm.monto.replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
    const resto = parseFloat((editForm.resto || '0').replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
    try {
      await updateItem.mutateAsync({
        id: editId, payment_id: payment.id,
        concepto: editForm.concepto.trim().toUpperCase(),
        monto, alias_cbu: editForm.alias_cbu, titular_cuenta: editForm.titular_cuenta,
        nro_factura: editForm.nro_factura, observaciones: editForm.observaciones, resto,
      });
      setEditId(null);
    } catch (err: any) {
      useModalStore.getState().showAlert('Error', err?.message || 'No se pudo actualizar el pago.');
    }
  };

  // PDF Generation
  const generatePDF = () => {
    const dateStr = new Date(payment.payment_date + 'T12:00:00').toLocaleDateString('es-AR', { day: '2-digit', month: '2-digit', year: 'numeric' });

    let html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Control de Pagos - ${dateStr}</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: Arial, sans-serif; font-size: 11px; padding: 30px; }
      h1 { text-align: center; font-size: 18px; margin-bottom: 15px; text-decoration: underline; }
      .header { display: flex; justify-content: space-between; margin-bottom: 15px; font-size: 11px; }
      .header span { font-weight: bold; }
      table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
      th, td { border: 1px solid #333; padding: 5px 8px; }
      th { background: #1a365d; color: white; text-align: center; font-size: 10px; text-transform: uppercase; }
      td { font-size: 10px; }
      .right { text-align: right; }
      .bold { font-weight: bold; }
      .total-row td { background: #e2e8f0; font-weight: bold; font-size: 11px; }
      .pagado { color: #22c55e; }
      .pendiente { color: #ef4444; }
      @media print { body { padding: 15px; } }
    </style></head><body>
    <h1>CONTROL DE PAGOS SEMANALES</h1>
    <div class="header">
      <span>FECHA ${dateStr}</span>
      <span>RESPONSABLE: ${(payment.responsible || 'N/A').toUpperCase()}</span>
    </div>
    <table>
      <thead><tr>
        <th>EMPRESA / CONCEPTO</th><th>MONTO</th><th>ALIAS O CBU</th>
        <th>TITULAR CUENTA</th><th>FACTURA / PERIODO</th><th>RESTO</th><th>OBSERVACIONES</th>
      </tr></thead><tbody>`;

    items.forEach(item => {
      html += `<tr>
        <td class="bold">${item.concepto}</td>
        <td class="right bold">${formatARS(Number(item.monto))}</td>
        <td class="bold">${item.alias_cbu || ''}</td>
        <td>${item.titular_cuenta || ''}</td>
        <td>${item.nro_factura || ''}</td>
        <td class="right">${Number(item.resto) > 0 ? formatARS(Number(item.resto)) : ''}</td>
        <td>${item.observaciones || ''}</td>
      </tr>`;
    });

    html += `<tr class="total-row">
      <td>TOTAL</td><td class="right">${formatARS(total)}</td>
      <td colspan="3"></td><td class="right">${totalResto > 0 ? formatARS(totalResto) : ''}</td>
      <td class="${pagados === items.length ? 'pagado' : 'pendiente'}">${pagados === items.length ? 'Pagado' : 'Pendiente'}</td>
    </tr></tbody></table>`;

    if (payment.notes) html += `<p style="margin-top:10px;font-size:10px;"><strong>Notas:</strong> ${payment.notes}</p>`;
    html += `<p style="text-align:center;margin-top:30px;font-size:9px;color:#999;">ECAR Construcciones · Sistema de Gestión</p></body></html>`;

    const printWin = window.open('', '_blank');
    if (printWin) {
      printWin.document.write(html);
      printWin.document.close();
      setTimeout(() => printWin.print(), 500);
    }
  };

  return (
    <div className="space-y-5">
      {/* Back + Header */}
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 transition-colors">
          <ArrowLeft size={18} />
        </button>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-lg text-gray-800">
              Control de Pagos — {new Date(payment.payment_date + 'T12:00:00').toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </h3>
            {payment.notes && (
              <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 text-ecar-blue text-xs font-black uppercase">
                {payment.notes}
              </span>
            )}
            {workerItemsCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                +{workerItemsCount} obreros en Pago a Trabajadores
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500">Responsable: {payment.responsible || 'N/A'} · {items.length} ítems · {pagados}/{items.length} pagados</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={visibleItems.length === 0}
            className="bg-emerald-600 text-white px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 hover:bg-emerald-700 disabled:opacity-40 shadow-xs transition-all"
          >
            <FileSpreadsheet size={14} /> Excel
          </button>
          <button onClick={generatePDF} className="bg-gray-800 text-white px-4 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 hover:bg-gray-900 shadow-xs transition-all">
            <Download size={14} /> PDF
          </button>
        </div>
      </div>

      {/* KPIs Mesa de Tesorería */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div className="kpi-card border-l-4 border-l-ecar-blue">
          <p className="text-xs font-bold text-slate-500 mb-1">Total Planilla</p>
          <p className="text-xl font-black font-mono text-slate-900 tabular-nums">{formatARS(total)}</p>
        </div>
        <div className="kpi-card border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between text-xs font-bold text-slate-500 mb-1">
            <span>Progreso de Pagos</span>
            <span className="font-mono text-emerald-700 tabular-nums">
              {items.length > 0 ? Math.round((pagados / items.length) * 100) : 0}%
            </span>
          </div>
          <p className="text-xl font-black font-mono text-emerald-700 tabular-nums">
            {pagados} <span className="text-sm font-medium text-slate-400">/ {items.length} ítems</span>
          </p>
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${items.length > 0 ? (pagados / items.length) * 100 : 0}%` }}
            />
          </div>
        </div>
        <div className="kpi-card border-l-4 border-l-amber-500">
          <p className="text-xs font-bold text-slate-500 mb-1">Restos / Saldos Pendientes</p>
          <p className="text-xl font-black font-mono text-amber-600 tabular-nums">{formatARS(totalResto)}</p>
        </div>
      </div>

      {/* Actions + Quick Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={() => setShowAdd(true)} className="bg-gradient-to-r from-ecar-blue to-ecar-blue text-white px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shadow-md hover:shadow-lg transition-all">
            <Plus size={14} /> Agregar Pago
          </button>
          {pendingGastos.length > 0 && (
            <button onClick={() => setShowImport(!showImport)} className="badge badge-warning">
              <Building2 size={14} /> Importar de Gastos ({pendingGastos.length})
            </button>
          )}
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-0.5 text-xs">
              {([
                { id: 'all', label: `Todos (${items.length})` },
                { id: 'pendientes', label: `Pendientes (${items.length - pagados})` },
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
                value={itemSearch}
                onChange={e => setItemSearch(e.target.value)}
                placeholder="Filtrar concepto, titular, CBU..."
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 w-52 focus:outline-none focus:ring-2 focus:ring-ecar-blue/30"
              />
            </div>
          </div>
        )}
      </div>

      {/* Import from gastos */}
      {showImport && pendingGastos.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
          <h4 className="font-bold text-amber-800 text-sm">Gastos operativos no pagados — {periodo}</h4>
          <div className="space-y-1 max-h-48 overflow-y-auto">
            {pendingGastos.map(g => (
              <div key={g.id} className="flex items-center justify-between bg-white rounded-lg border border-amber-100 p-2.5">
                <div>
                  <span className="text-sm font-medium text-gray-800">{g.item_desc}</span>
                  <span className="text-xs text-gray-400 ml-2">{g.alias_cbu && `· ${g.alias_cbu}`}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-sm text-gray-700">{formatARS(Number(g.monto))}</span>
                  <button onClick={() => handleImport(g)} className="bg-amber-500 text-white px-2.5 py-1 rounded-lg text-xs font-bold hover:bg-amber-600 transition-colors">
                    + Importar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add form modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h4 className="font-bold text-lg text-gray-800 flex items-center gap-2"><Plus size={18} className="text-ecar-blue" /> Nuevo Pago</h4>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Empresa / Concepto</label>
                <input value={form.concepto} onChange={e => setForm({ ...form, concepto: e.target.value })} placeholder="Ej: TANKITO" className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Monto</label>
                <input value={form.monto} onChange={e => setForm({ ...form, monto: e.target.value })} placeholder="0.00" className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Alias / CBU</label>
                <input value={form.alias_cbu} onChange={e => setForm({ ...form, alias_cbu: e.target.value })} placeholder="ALIAS.CUENTA" className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Titular Cuenta</label>
                <input value={form.titular_cuenta} onChange={e => setForm({ ...form, titular_cuenta: e.target.value })} placeholder="NOMBRE TITULAR" className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Nro. Factura / Periodo</label>
                <input value={form.nro_factura} onChange={e => setForm({ ...form, nro_factura: e.target.value })} placeholder="71103" className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Observaciones</label>
                <input value={form.observaciones} onChange={e => setForm({ ...form, observaciones: e.target.value })} placeholder="CANCELACIÓN, etc." className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 justify-end pt-3 border-t mt-4">
              <button onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancelar</button>
              <button
                type="button"
                onClick={() => handleAdd(true)}
                disabled={!form.concepto.trim() || !form.monto || createItem.isPending}
                className="btn-secondary text-xs py-2 px-3.5 disabled:opacity-50 cursor-pointer"
              >
                <Plus size={14} /> Guardar y cargar otro
              </button>
              <button onClick={() => handleAdd(false)} disabled={!form.concepto.trim() || !form.monto || createItem.isPending} className="btn-primary text-xs py-2 px-4 cursor-pointer">
                <Save size={15} /> Guardar Pago
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Import Modal */}
      {importGasto && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h4 className="font-bold text-lg text-gray-800 flex items-center gap-2"><Building2 size={18} className="text-amber-600" /> Importar Gasto</h4>
              <button onClick={() => setImportGasto(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-4">
                Importe pendiente para <span className="font-bold text-gray-800">{importGasto.item_desc}</span>: <br/><span className="font-mono font-bold text-amber-600">{formatARS(importGasto.pendiente)}</span>
              </p>
              <label className="text-xs font-bold text-gray-500 uppercase block mb-1">¿Cuánto desea cargar en este pago?</label>
              <input value={importMonto} onChange={e => setImportMonto(e.target.value)} className="w-full px-4 py-2.5 border rounded-xl text-lg font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" autoFocus />
            </div>
            <div className="flex gap-3 justify-end pt-3 border-t mt-4">
              <button onClick={() => setImportGasto(null)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-100">Cancelar</button>
              <button onClick={confirmImport} disabled={!importMonto} className="bg-amber-500 text-white px-5 py-2.5 rounded-xl font-bold text-sm disabled:opacity-40 hover:bg-amber-600 transition-colors shadow-md">
                Importar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit form modal */}
      {editId && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h4 className="font-bold text-lg text-gray-800 flex items-center gap-2"><Edit2 size={18} className="text-ecar-blue" /> Editar Pago</h4>
              <button onClick={() => setEditId(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Empresa / Concepto</label>
                <input value={editForm.concepto} onChange={e => setEditForm({ ...editForm, concepto: e.target.value })} className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Monto</label>
                <input value={editForm.monto} onChange={e => setEditForm({ ...editForm, monto: e.target.value })} className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Alias / CBU</label>
                <input value={editForm.alias_cbu} onChange={e => setEditForm({ ...editForm, alias_cbu: e.target.value })} className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Titular Cuenta</label>
                <input value={editForm.titular_cuenta} onChange={e => setEditForm({ ...editForm, titular_cuenta: e.target.value })} className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Nro. Factura / Periodo</label>
                <input value={editForm.nro_factura} onChange={e => setEditForm({ ...editForm, nro_factura: e.target.value })} className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Resto (Pendiente)</label>
                <input value={editForm.resto} onChange={e => setEditForm({ ...editForm, resto: e.target.value })} className="w-full px-4 py-2.5 border rounded-xl text-sm font-mono bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Observaciones</label>
                <input value={editForm.observaciones} onChange={e => setEditForm({ ...editForm, observaciones: e.target.value })} className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-3 border-t mt-4">
              <button onClick={() => setEditId(null)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-100">Cancelar</button>
              <button onClick={handleSaveEdit} disabled={!editForm.concepto?.trim() || !editForm.monto} className="btn-primary">
                <Save size={16} /> Guardar Cambios
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="light-card-flat overflow-hidden">
        {isLoading ? (
          <TableSkeleton rows={5} cols={7} />
        ) : items.length === 0 ? (
          <div className="text-center py-14 text-slate-400 text-sm">Sin ítems. Agregá pagos o importá desde gastos operativos.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead className="sticky-thead">
                <tr>
                  <th>Empresa / Concepto</th>
                  <th className="text-right">Monto</th>
                  <th>Alias o CBU</th>
                  <th>Titular Cuenta</th>
                  <th>Factura / Periodo</th>
                  <th className="text-right">Resto</th>
                  <th>Observaciones</th>
                  <th className="text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {visibleItems.map(item => {
                  const isPartial = item.pagado && Number(item.resto) > 0;
                  return (
                    <tr key={item.id} className={`${isPartial ? 'bg-amber-50/40' : item.pagado ? 'bg-emerald-50/30' : ''}`}>
                      <td className="font-bold text-xs text-slate-800">
                        <div className="flex items-center gap-2 flex-wrap">
                          {item.source_type === 'gastos_operativos' && <span className="text-[9px] bg-amber-100 text-amber-700 px-1.5 py-0.5 rounded font-bold">GO</span>}
                          {item.concepto}
                          {isPartial && <span className="badge badge-pending">Parcial</span>}
                        </div>
                      </td>
                      <td className="text-right font-mono font-bold text-slate-900 tabular-nums">{formatARS(Number(item.monto))}</td>
                      <td className="font-mono text-xs text-slate-700">
                        {item.alias_cbu ? (
                          <div className="inline-flex items-center gap-1.5 bg-slate-50 border border-slate-200/80 px-2 py-1 rounded-md">
                            <span className="font-semibold select-all">{item.alias_cbu}</span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(item.alias_cbu);
                                useModalStore.getState().showToast('Alias / CBU copiado', item.alias_cbu);
                              }}
                              className="text-slate-400 hover:text-ecar-blue transition-colors cursor-pointer"
                              title="Copiar Alias / CBU al portapapeles"
                            >
                              <Copy size={12} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="text-slate-600 text-xs">{item.titular_cuenta || '—'}</td>
                      <td className="text-slate-600 text-xs font-mono">{item.nro_factura || '—'}</td>
                      <td className={`text-right font-mono text-xs font-bold tabular-nums ${isPartial ? 'text-amber-600' : 'text-slate-400'}`}>
                        {Number(item.resto) > 0 ? formatARS(Number(item.resto)) : '—'}
                      </td>
                      <td className="text-slate-500 text-xs">{item.observaciones || '—'}</td>
                      <td className="text-center px-2">
                        <div className="flex items-center justify-center gap-2">
                          <button 
                            onClick={() => handleTogglePagado(item)} 
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm border ${
                              isPartial 
                                ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100' 
                                : item.pagado 
                                  ? 'bg-green-50 text-green-700 border-green-200 hover:bg-green-100' 
                                  : 'bg-white text-gray-600 border-gray-300 hover:border-green-500 hover:text-green-600 hover:bg-green-50'
                            }`}
                            title={isPartial ? 'Pago Parcial' : item.pagado ? 'Pagado' : 'Marcar como pagado'}
                          >
                            <Check size={14} />
                            {isPartial ? 'Parcial' : item.pagado ? 'Pagado' : 'Confirmar'}
                          </button>
                          <button onClick={() => startEdit(item)} className="p-1.5 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors border border-transparent hover:border-blue-100" title="Editar"><Edit2 size={14} /></button>
                          <button
                            onClick={async () => {
                              if (await useModalStore.getState().showConfirm('Eliminar Pago', `¿Seguro que deseás eliminar el pago "${item.concepto}" por ${formatARS(Number(item.monto))}?`)) {
                                deleteItem.mutate({ id: item.id, payment_id: payment.id });
                              }
                            }}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors border border-transparent hover:border-red-100"
                            title="Eliminar"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                )})}
                {/* Total row clínica */}
                <tr className="bg-slate-50 border-t-2 border-slate-200 font-bold">
                  <td className="text-xs uppercase text-slate-700">Total Planilla</td>
                  <td className="text-right font-mono font-black text-sm text-slate-900 tabular-nums">{formatARS(total)}</td>
                  <td colSpan={3}></td>
                  <td className="text-right font-mono text-xs text-amber-700 tabular-nums">{totalResto > 0 ? formatARS(totalResto) : '—'}</td>
                  <td>
                    <span className={`badge ${pagados === items.length && items.length > 0 ? 'badge-success' : 'badge-pending'}`}>
                      {pagados === items.length && items.length > 0 ? 'Completado' : `${pagados}/${items.length} pagados`}
                    </span>
                  </td>
                  <td></td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

// ─── Planilla Row in Main List ───
const PaymentPlanillaRow: React.FC<{
  payment: any;
  onSelect: () => void;
  onDeletePayment: () => Promise<void>;
}> = ({ payment, onSelect, onDeletePayment }) => {
  const { data: rawItems = [] } = useWeeklyPaymentItems(payment.id);
  const deleteItem = useDeleteWeeklyPaymentItem();

  const manualItems = rawItems.filter((i: any) => i.source_type !== 'sueldos_obreros');
  const workerItems = rawItems.filter((i: any) => i.source_type === 'sueldos_obreros');
  const totalManual = manualItems.reduce((s: number, i: any) => s + Number(i.monto || 0), 0);
  const pagadosManual = manualItems.filter((i: any) => i.pagado).length;

  const handleSafeDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (workerItems.length > 0) {
      if (manualItems.length === 0) {
        useModalStore.getState().showAlert(
          'Planilla con Pagos a Trabajadores',
          `Esta planilla tiene ${workerItems.length} pago(s) cargados en "Pago a Trabajadores". Para no borrar esos pagos de obreros, gestioná esa nómina desde Pago a Trabajadores.`
        );
        return;
      }
      const ok = await useModalStore.getState().showConfirm(
        'Vaciar Pagos Semanales',
        `Esta planilla también contiene ${workerItems.length} pago(s) en "Pago a Trabajadores". ¿Deseás eliminar únicamente los ${manualItems.length} pagos de esta vista manteniendo intactos los pagos a trabajadores?`
      );
      if (ok) {
        for (const mi of manualItems) {
          await deleteItem.mutateAsync({ id: mi.id, payment_id: payment.id });
        }
        useModalStore.getState().showToast('Pagos eliminados', 'Se eliminaron los pagos semanales manteniendo intactos los pagos a trabajadores.');
      }
      return;
    }

    if (await useModalStore.getState().showConfirm('Confirmar Eliminación', '¿Seguro que deseás borrar esta planilla de pagos de forma definitiva? Se perderán todos sus ítems.')) {
      await onDeletePayment();
    }
  };

  return (
    <tr className="group hover:bg-blue-50/50 transition-colors cursor-pointer" onClick={onSelect}>
      <td>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-ecar-blueLight flex items-center justify-center shrink-0">
            <Calendar size={14} className="text-ecar-blue" />
          </div>
          <span className="font-bold text-gray-800 text-sm">
            {new Date(payment.payment_date + 'T12:00:00').toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
      </td>
      <td>
        <div className="flex items-center gap-2 flex-wrap">
          {payment.notes ? (
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-ecar-blue font-bold text-xs uppercase tracking-wide border border-blue-100">
              {payment.notes}
            </span>
          ) : (
            <span className="text-xs text-gray-400">—</span>
          )}
          {workerItems.length > 0 && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-semibold border border-amber-200" title="Obreros cargados en Pago a Trabajadores">
              +{workerItems.length} Trab.
            </span>
          )}
        </div>
      </td>
      <td>
        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wide">{payment.responsible}</span>
      </td>
      <td>
        <div className="flex flex-col">
          <span className="text-xs font-bold text-gray-800">{manualItems.length} ítems</span>
          <span className="text-[10px] text-gray-500 uppercase">{pagadosManual}/{manualItems.length} Pagados</span>
        </div>
      </td>
      <td className="text-right">
        <span className="font-mono font-bold text-gray-900">{manualItems.length > 0 ? formatARS(totalManual) : '—'}</span>
      </td>
      <td className="text-center">
        <div className="flex items-center justify-center gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
          <button onClick={(e) => { e.stopPropagation(); onSelect(); }} className="p-2 rounded-lg bg-gray-50 hover:bg-blue-100 text-gray-400 hover:text-blue-600 transition-colors" title="Ver Detalles">
            <ChevronRight size={14} />
          </button>
          <button 
            onClick={handleSafeDelete}
            className="p-2 rounded-lg bg-gray-50 hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
            title="Eliminar Planilla"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </td>
    </tr>
  );
};

// ─── Main Module ───
export const PaymentsModule: React.FC = () => {
  const { profile } = useAuth();
  const { data: payments = [], isLoading } = useWeeklyPayments();
  const createPayment = useCreateWeeklyPayment();
  const deletePayment = useDeleteWeeklyPayment();

  const [selectedPayment, setSelectedPayment] = useState<any>(null);
  const [showNew, setShowNew] = useState(false);
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newResponsible, setNewResponsible] = useState(profile?.full_name || '');
  const [newNotes, setNewNotes] = useState('');

  const handleCreate = async () => {
    const result = await createPayment.mutateAsync({
      payment_date: newDate,
      responsible: newResponsible.toUpperCase(),
      notes: newNotes || undefined,
    });
    setShowNew(false);
    setNewNotes('');
    setSelectedPayment(result);
  };

  if (selectedPayment) {
    return <PaymentDetail payment={selectedPayment} onBack={() => setSelectedPayment(null)} />;
  }

  return (
    <div className="space-y-5">
      {/* Cabecera Clínica Compacta */}
      <div className="clinical-module-header flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-lg text-slate-900 flex items-center gap-2">
            <Banknote size={20} className="text-ecar-blue" /> Control de Pagos Semanales
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">
            Planillas semanales de tesorería con copiado rápido de Alias/CBU y exportación PDF
          </p>
        </div>
        <button onClick={() => setShowNew(true)} className="btn-primary text-xs py-2 px-3.5 self-start sm:self-auto cursor-pointer">
          <Plus size={15} /> Nueva Planilla de Pagos
        </button>
      </div>

      {/* New payment form modal */}
      {showNew && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h4 className="font-bold text-lg text-gray-800">Nueva Planilla de Pagos</h4>
              <button onClick={() => setShowNew(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Fecha de Pago</label>
                <input type="date" value={newDate} onChange={e => setNewDate(e.target.value)} className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Responsable</label>
                <input value={newResponsible} onChange={e => setNewResponsible(e.target.value)} placeholder="ADOLFO" className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
              <div className="sm:col-span-3">
                <label className="text-xs font-bold text-gray-500 uppercase block mb-1">Empresa / Notas (Ej: ECAR SAS / REGALADO CARLOS A)</label>
                <input value={newNotes} onChange={e => setNewNotes(e.target.value)} placeholder="Ej: ECAR SAS" className="w-full px-4 py-2.5 border rounded-xl text-sm bg-gray-50 focus:bg-white focus:ring-2 ring-ecar-blueLight transition-all" />
              </div>
            </div>
            <div className="flex gap-3 justify-end pt-3 border-t mt-4">
              <button onClick={() => setShowNew(false)} className="px-5 py-2.5 rounded-xl text-sm font-bold text-gray-600 hover:bg-gray-100">Cancelar</button>
              <button onClick={handleCreate} disabled={!newDate || !newResponsible.trim()} className="btn-primary">
                Crear Planilla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payments list */}
      {isLoading ? (
        <TableSkeleton rows={5} cols={6} />
      ) : payments.length === 0 ? (
        <div className="light-card p-1">
          <Banknote size={48} className="mx-auto text-gray-300 mb-3" />
          <h4 className="font-bold text-gray-500">Sin planillas de pago</h4>
          <p className="text-sm text-gray-400 mt-1">Creá tu primera planilla semanal para empezar a controlar pagos.</p>
        </div>
      ) : (
        <div className="light-card overflow-hidden border border-gray-100">
          <table className="data-table">
            <thead>
              <tr>
                <th>Fecha de Pago</th>
                <th>Empresa / Notas</th>
                <th>Responsable</th>
                <th>Ítems</th>
                <th className="text-right">Total Planilla</th>
                <th className="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <PaymentPlanillaRow
                  key={p.id}
                  payment={p}
                  onSelect={() => setSelectedPayment(p)}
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
