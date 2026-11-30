import React from 'react';

export const KpiSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  const gridCols =
    count === 5
      ? 'grid-cols-2 md:grid-cols-5'
      : count === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : 'grid-cols-2 md:grid-cols-4';

  return (
    <div className={`grid ${gridCols} gap-3.5`}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 rounded-xl p-4 space-y-2.5 animate-pulse"
        >
          <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded" />
          <div className="h-7 w-20 bg-slate-200 dark:bg-slate-700 rounded-md" />
          <div className="h-2.5 w-32 bg-slate-100 dark:bg-slate-700/60 rounded" />
        </div>
      ))}
    </div>
  );
};

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 6, cols = 6 }) => {
  return (
    <div className="bg-white dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700/60 rounded-xl overflow-hidden animate-pulse">
      <div className="bg-slate-50 dark:bg-slate-800 px-4 py-3 border-b border-slate-200 dark:border-slate-700 flex items-center gap-4">
        {Array.from({ length: cols }).map((_, idx) => (
          <div key={idx} className="h-3 flex-1 bg-slate-200 dark:bg-slate-700 rounded" />
        ))}
      </div>
      <div className="divide-y divide-slate-100 dark:divide-slate-700/50">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-4 py-3.5 flex items-center gap-4">
            {Array.from({ length: cols }).map((__, cIdx) => (
              <div
                key={cIdx}
                className={`h-3.5 flex-1 rounded ${
                  cIdx === 0 ? 'bg-slate-200 dark:bg-slate-700 max-w-[110px]' : 'bg-slate-100 dark:bg-slate-700/60'
                }`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
