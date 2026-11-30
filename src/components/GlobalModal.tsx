import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, HelpCircle, Trash2, CheckCircle2, Info, X } from 'lucide-react';
import { useModalStore } from '../store/useModalStore';

export const GlobalModal: React.FC = () => {
  const { isOpen, type, title, message, confirm, cancel, toasts, dismissToast } = useModalStore();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  const isDanger =
    title.toLowerCase().includes('eliminar') ||
    title.toLowerCase().includes('borrar') ||
    title.toLowerCase().includes('baja') ||
    title.toLowerCase().includes('rechazar');

  return createPortal(
    <>
      {/* Stack de Toasts Clínicos No Bloqueantes */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-5 right-5 z-[99998] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 border-l-4 border-l-emerald-500 rounded-xl shadow-lg px-4 py-3 flex items-start gap-3 animate-fade-in"
            >
              <div
                className={`mt-0.5 shrink-0 ${
                  toast.variant === 'success' ? 'text-emerald-600 dark:text-emerald-400' : 'text-ecar-blue dark:text-sky-400'
                }`}
              >
                {toast.variant === 'success' ? <CheckCircle2 size={18} /> : <Info size={18} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-white leading-tight">{toast.title}</p>
                {toast.message && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-snug line-clamp-3">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5 rounded transition-colors cursor-pointer"
                aria-label="Cerrar notificación"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Modal Bloqueante para Confirmaciones y Errores/Alertas Críticas */}
      {isOpen && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fade-in"
          style={{ margin: 0, top: 0, left: 0, right: 0, bottom: 0 }}
          onClick={cancel}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 my-auto max-h-[90vh] flex flex-col"
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-xl shrink-0 ${
                    isDanger
                      ? 'bg-rose-100 text-rose-600'
                      : type === 'alert'
                        ? 'bg-amber-100 text-amber-600'
                        : 'bg-blue-100 text-ecar-blue'
                  }`}
                >
                  {isDanger ? <Trash2 size={22} /> : type === 'alert' ? <AlertCircle size={22} /> : <HelpCircle size={22} />}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className={`text-base font-bold mb-1.5 ${isDanger ? 'text-rose-600' : 'text-slate-900'}`}>{title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed break-words">{message}</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 px-6 py-3.5 flex justify-end items-center gap-3 border-t border-slate-100">
              {type === 'confirm' && (
                <button
                  type="button"
                  onClick={cancel}
                  className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-all cursor-pointer"
                >
                  Cancelar
                </button>
              )}
              <button
                type="button"
                onClick={confirm}
                autoFocus
                className={`px-5 py-2 text-xs font-bold text-white rounded-lg transition-all shadow-sm active:scale-95 cursor-pointer ${
                  isDanger
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : type === 'alert'
                      ? 'bg-amber-500 hover:bg-amber-600'
                      : 'bg-ecar-blue hover:bg-ecar-blueDark'
                }`}
              >
                {type === 'confirm' ? (isDanger ? 'Eliminar' : 'Confirmar') : 'Entendido'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>,
    document.body
  );
};
