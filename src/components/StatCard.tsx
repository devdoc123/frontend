import { ReactNode } from 'react';

export function StatCard({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: 'default' | 'positive' | 'negative' | 'warning';
}) {
  const toneCls =
    tone === 'positive'
      ? 'text-brand-700'
      : tone === 'negative'
      ? 'text-red-600'
      : tone === 'warning'
      ? 'text-amber-600'
      : 'text-slate-900';
  return (
    <div className="card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${toneCls}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}
