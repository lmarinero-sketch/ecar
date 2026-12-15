import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface OrderNoteWorkflowStepperProps {
  /** 1..5 */
  currentStep: 1 | 2 | 3 | 4 | 5;
}

const STEPS = [
  { num: 1, area: '01 · GER. LOGÍSTICA', title: 'Carga la nota + presupuestos' },
  { num: 2, area: '02 · GER. COMPRAS', title: 'La recibe en Pedidos' },
  { num: 3, area: '03 · GER. COMPRAS', title: 'Decide por ítem' },
  { num: 4, area: '04 · GER. COMPRAS', title: 'Genera y emite la OC' },
  { num: 5, area: '05 · GER. LOGÍSTICA', title: 'Recibe nota aprobada + OC' },
] as const;

export const OrderNoteWorkflowStepper: React.FC<OrderNoteWorkflowStepperProps> = ({ currentStep }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
      {STEPS.map(step => {
        const isDone = step.num < currentStep;
        const isCurrent = step.num === currentStep;
        return (
          <div
            key={step.num}
            className={`rounded-xl border px-3 py-2.5 transition-all ${
              isCurrent
                ? 'bg-sky-50/90 border-ecar-blue ring-1 ring-ecar-blue/25'
                : isDone
                  ? 'bg-emerald-50/50 border-emerald-200'
                  : 'bg-white border-slate-200/90 opacity-75'
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className={`text-[9.5px] font-extrabold uppercase tracking-wider ${
                  isCurrent
                    ? 'text-ecar-blue'
                    : isDone
                      ? 'text-emerald-700'
                      : 'text-slate-400'
                }`}
              >
                {step.area}
              </span>
              {isDone && <CheckCircle2 size={12} className="text-emerald-600 shrink-0" />}
            </div>
            <div
              className={`text-[11.5px] font-bold mt-0.5 leading-snug ${
                isCurrent ? 'text-slate-900' : isDone ? 'text-slate-700' : 'text-slate-500'
              }`}
            >
              {step.title}
            </div>
          </div>
        );
      })}
    </div>
  );
};
