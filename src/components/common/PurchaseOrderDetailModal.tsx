import React from 'react';
import {
  FileSignature,
  X,
  FileDown,
  Building2,
  Calendar,
  MapPin,
  CreditCard,
  CheckCircle2,
  Clock,
  FileText,
} from 'lucide-react';
import type { PurchaseOrder } from '../../lib/types';
import { exportPurchaseOrderPdf } from '../../lib/orderPdfExport';

interface PurchaseOrderDetailModalProps {
  po: PurchaseOrder | null;
  onClose: () => void;
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  borrador: { label: 'Borrador', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  pendiente_aprobacion: { label: 'Pend. Aprobación', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  aprobada: { label: 'Aprobada', cls: 'bg-blue-50 text-ecar-blue border-blue-200' },
  emitida: { label: 'Emitida', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  entregada_parcial: { label: 'Entrega Parcial', cls: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  entregada: { label: 'Entregada', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  cerrada: { label: 'Cerrada', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  cancelada: { label: 'Cancelada', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

function formatARS(val: number): string {
  return `$ ${Math.round(val || 0).toLocaleString('es-AR')}`;
}

function formatDateAR(iso?: string | null): string {
  if (!iso) return 'A convenir';
  const clean = iso.slice(0, 10);
  const p = clean.split('-');
  if (p.length !== 3) return iso;
  return `${p[2]}/${p[1]}/${p[0]}`;
}

export const PurchaseOrderDetailModal: React.FC<PurchaseOrderDetailModalProps> = ({
  po,
  onClose,
}) => {
  if (!po) return null;

  const st = STATUS_BADGE[po.status] || {
    label: po.status,
    cls: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-xl border border-slate-200 shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileSignature size={17} className="text-sky-300 shrink-0" />
              <span className="font-mono font-bold text-base tracking-tight">{po.po_number}</span>
              <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.cls}`}>
                {st.label}
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5 truncate">
              Proveedor: <strong className="text-white">{po.supplier_name}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {po.status !== 'borrador' && po.supplier_name !== 'A Definir' ? (
              <button
                type="button"
                onClick={() => exportPurchaseOrderPdf(po)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ecar-blue text-white text-xs font-bold hover:bg-blue-700 transition-colors"
              >
                <FileDown size={14} /> Descargar PDF
              </button>
            ) : (
              <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 border border-amber-400/30 text-[11px] font-semibold">
                Pendiente de emisión
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Building2 size={11} /> Proveedor
              </div>
              <div className="text-xs font-bold text-slate-900 mt-1">{po.supplier_name}</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Calendar size={11} /> Fecha de entrega
              </div>
              <div className="text-xs font-bold text-slate-900 mt-1 tabular-nums">
                {formatDateAR(po.delivery_date)}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <MapPin size={11} /> Lugar de entrega
              </div>
              <div className="text-xs font-bold text-slate-900 mt-1">
                {po.delivery_location || po.project?.name || 'Pañol Central'}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <CreditCard size={11} /> Condición de pago
              </div>
              <div className="text-xs font-bold text-slate-900 mt-1">
                {po.payment_condition || 'A convenir'}
              </div>
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-800">
              Ítems incluidos ({(po.items || []).length})
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-2 pl-4 pr-2 w-10">N°</th>
                    <th className="py-2 px-3">Descripción</th>
                    <th className="py-2 px-3 text-right">Cantidad</th>
                    <th className="py-2 px-3 text-right">Precio Unit.</th>
                    <th className="py-2 pl-3 pr-4 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {(po.items || []).map((it, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-2.5 pl-4 pr-2 font-mono text-slate-400">{idx + 1}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{it.description}</td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {it.quantity} {it.unit || 'u'}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-slate-700 whitespace-nowrap">
                        {formatARS(it.unit_price)}
                      </td>
                      <td className="py-2.5 pl-3 pr-4 text-right tabular-nums font-bold text-slate-900 whitespace-nowrap">
                        {formatARS(it.subtotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200">
                    <td colSpan={4} className="py-3 px-3 text-right text-xs font-bold uppercase text-slate-600">
                      Total Orden de Compra
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right text-base font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatARS(po.total_amount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Notes & Audit */}
          {po.notes && (
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
              <FileText size={14} className="text-slate-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-800">Notas / Trazabilidad:</span> {po.notes}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 pt-1">
            <span className="inline-flex items-center gap-1">
              {po.status === 'emitida' || po.status === 'aprobada' ? (
                <CheckCircle2 size={12} className="text-emerald-600" />
              ) : (
                <Clock size={12} className="text-amber-500" />
              )}
              Emitida por: <strong className="text-slate-700">{po.approved_by || po.created_by || 'Ger. Compras'}</strong>
            </span>
            <span className="tabular-nums">Fecha emisión: {formatDateAR(po.created_at)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
