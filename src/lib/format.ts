let currencyCode = 'PKR';

export function setCurrency(code: string) {
  currencyCode = code || 'PKR';
}

export function money(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  return `${currencyCode} ${n.toLocaleString('en-PK', { maximumFractionDigits: 0 })}`;
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  const d = new Date(value);
  if (isNaN(d.getTime())) return value;
  return d.toLocaleString('en-GB', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function daysUntil(dateStr: string | null | undefined): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr.slice(0, 10)}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / 86400000);
}

export function membershipBadge(state?: string | null): { label: string; className: string } {
  switch (state) {
    case 'active':
      return { label: 'Active', className: 'bg-brand-100 text-brand-800' };
    case 'grace':
      return { label: 'In Grace', className: 'bg-amber-100 text-amber-800' };
    case 'expired':
      return { label: 'Expired', className: 'bg-red-100 text-red-700' };
    default:
      return { label: 'No Plan', className: 'bg-slate-100 text-slate-600' };
  }
}
