'use client';

import React from 'react';

export function MiniBarChart({
  title,
  data,
  accentClass = 'bg-indigo-600',
}: {
  title: string;
  data: Array<{ date: string; count: number }>;
  accentClass?: string;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((sum, d) => sum + d.count, 0);
  const visible = data.slice(-14);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <span className="text-xs font-medium text-slate-500">{total} in period</span>
      </div>
      <div className="flex h-36 items-end gap-1.5 pt-4">
        {visible.map((point) => {
          const pct = Math.max(4, Math.round((point.count / maxVal) * 100));
          return (
            <div key={point.date} className="group relative flex flex-1 flex-col items-center justify-end h-full">
              <div
                className={`w-full rounded-t transition-all ${point.count > 0 ? accentClass : 'bg-slate-100'}`}
                style={{ height: `${point.count > 0 ? pct : 6}%` }}
                title={`${point.date}: ${point.count}`}
              />
              <span className="mt-1.5 text-[10px] text-slate-400">
                {point.date.slice(5)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CategoryBreakdownChart({
  title,
  items,
}: {
  title: string;
  items: Array<{ category: string; count: number }>;
}) {
  const total = Math.max(1, items.reduce((sum, i) => sum + i.count, 0));
  const colors = [
    'bg-amber-500',
    'bg-indigo-600',
    'bg-emerald-600',
    'bg-rose-500',
    'bg-sky-500',
    'bg-violet-600',
    'bg-slate-600',
  ];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        <span className="text-xs font-medium text-slate-500">{items.reduce((s, i) => s + i.count, 0)} events</span>
      </div>
      {items.length === 0 ? (
        <p className="py-10 text-center text-xs text-slate-400">No event category data yet.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item, idx) => {
            const pct = Math.round((item.count / total) * 100);
            return (
              <div key={item.category} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{item.category.replace(/_/g, ' ')}</span>
                  <span className="text-slate-500">
                    {item.count} ({pct}%)
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${colors[idx % colors.length]}`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
