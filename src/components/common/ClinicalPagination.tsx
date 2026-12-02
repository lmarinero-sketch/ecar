import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface ClinicalPaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
  isFetching?: boolean;
}

export const ClinicalPagination: React.FC<ClinicalPaginationProps> = ({
  currentPage,
  totalItems,
  pageSize = 50,
  onPageChange,
  itemLabel = 'registros',
  isFetching = false,
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalItems === 0) return null;

  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const from = (safePage - 1) * pageSize + 1;
  const to = Math.min(safePage * pageSize, totalItems);

  // Build compact page window (up to 5 visible page numbers)
  const pages: number[] = [];
  const half = 2;
  let start = Math.max(1, safePage - half);
  let end = Math.min(totalPages, start + 4);
  if (end - start < 4) {
    start = Math.max(1, end - 4);
  }
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  return (
    <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs tabular-nums">
      <div className="text-slate-600 flex items-center gap-2">
        <span>
          Mostrando <span className="font-bold text-slate-900">{from.toLocaleString('es-AR')}</span>–
          <span className="font-bold text-slate-900">{to.toLocaleString('es-AR')}</span> de{' '}
          <span className="font-bold text-slate-900">{totalItems.toLocaleString('es-AR')}</span> {itemLabel}
        </span>
        <span className="text-[11px] text-slate-400 hidden md:inline">
          · Máx. {pageSize} por página
        </span>
        {isFetching && (
          <span className="text-[11px] font-semibold text-ecar-blue animate-pulse">Actualizando...</span>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(1)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Primera página"
          >
            <ChevronsLeft size={14} />
          </button>
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
          >
            <ChevronLeft size={14} /> Anterior
          </button>

          <div className="flex items-center gap-1 mx-1">
            {pages.map(p => (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                className={`min-w-[30px] h-[30px] px-2 rounded-lg text-xs font-bold transition-colors ${
                  p === safePage
                    ? 'bg-ecar-blue text-white shadow-2xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
          >
            Siguiente <ChevronRight size={14} />
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(totalPages)}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            title="Última página"
          >
            <ChevronsRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};
