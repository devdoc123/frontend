'use client';

import useSWR from 'swr';
import { swrFetcher } from '@/lib/api';
import { money, formatDate } from '@/lib/format';
import { PageHeader, Spinner, EmptyState } from '@/components/ui';
import { StatCard } from '@/components/StatCard';
import { ChartCard, BarTrend, LineTrend, Donut } from '@/components/Charts';
import { useAuth } from '@/lib/auth';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function ReportsPage() {
  const { can } = useAuth();
  const year = new Date().getFullYear();
  const fin = can('reports.financial');

  const { data: pnl } = useSWR<any>(fin ? '/reports/profit-loss' : null, swrFetcher);
  const { data: monthly } = useSWR<any>(fin ? `/reports/monthly-revenue?year=${year}` : null, swrFetcher);
  const { data: collection } = useSWR<any>(fin ? '/reports/collection-trend' : null, swrFetcher);
  const { data: trainers } = useSWR<any>(fin ? '/reports/trainer-revenue' : null, swrFetcher);
  const { data: plans } = useSWR<any>('/reports/plan-performance', swrFetcher);
  const { data: snapshot } = useSWR<any>('/reports/owner-snapshot', swrFetcher);
  const { data: stopped } = useSWR<any>('/reports/stopped-coming?days=14', swrFetcher);
  const { data: dailyCash } = useSWR<any>(fin ? '/reports/daily-cash' : null, swrFetcher);

  return (
    <div>
      <PageHeader title="Reports" subtitle="Business intelligence & analytics" />

      {snapshot && (
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Best Selling Plan" value={snapshot.bestPlan?.label ?? '-'} hint={snapshot.bestPlan ? `${snapshot.bestPlan.sold} sold` : ''} />
          <StatCard label="Top Trainer" value={snapshot.topTrainer?.trainer_name ?? '-'} hint={snapshot.topTrainer ? money(snapshot.topTrainer.revenue) : ''} />
          <StatCard
            label="Highest Growth Month"
            value={snapshot.highestGrowthMonth ? MONTHS[snapshot.highestGrowthMonth.month - 1] : '-'}
            hint={snapshot.highestGrowthMonth ? `${snapshot.highestGrowthMonth.new_members} new` : ''}
          />
        </div>
      )}

      {fin && pnl && (
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <StatCard label="Income (30d)" value={money(pnl.totalIncome)} tone="positive" />
          <StatCard label="Expenses (30d)" value={money(pnl.totalExpenses)} tone="warning" />
          <StatCard label="Net Profit (30d)" value={money(pnl.netProfit)} tone={pnl.netProfit >= 0 ? 'positive' : 'negative'} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {fin && monthly && (
          <ChartCard title={`Monthly Revenue ${year}`}>
            <BarTrend data={monthly.months.map((m: any) => ({ label: MONTHS[m.month - 1], value: m.income }))} />
          </ChartCard>
        )}
        {fin && collection && (
          <ChartCard title="Collection Trend (30d)">
            <LineTrend data={collection.points.map((p: any) => ({ label: p.label.slice(5), value: p.value }))} />
          </ChartCard>
        )}
        {plans && (
          <ChartCard title="Plan Performance">
            <Donut data={plans.plans.map((p: any) => ({ label: p.label, value: p.sold }))} />
          </ChartCard>
        )}
        {fin && dailyCash && (
          <ChartCard title="Today's Collections by Method">
            <Donut data={dailyCash.collectionsByMethod.map((m: any) => ({ label: m.label, value: m.value }))} />
          </ChartCard>
        )}
      </div>

      {fin && trainers && (
        <Section title="Trainer Revenue">
          {trainers.trainers.length === 0 ? (
            <EmptyState title="No trainer data" />
          ) : (
            <Table
              head={['Trainer', 'Members', 'Revenue', 'Commission']}
              rows={trainers.trainers.map((t: any) => [t.trainer_name, t.members, money(t.revenue), money(t.commission)])}
            />
          )}
        </Section>
      )}

      <Section title="Members Who Stopped Coming (14+ days)">
        {!stopped ? (
          <Loader />
        ) : stopped.members.length === 0 ? (
          <EmptyState title="Everyone's showing up!" />
        ) : (
          <Table
            head={['Member', 'Code', 'Last Attendance']}
            rows={stopped.members.map((m: any) => [m.full_name, m.member_code, m.last_attendance ? formatDate(m.last_attendance) : 'Never'])}
          />
        )}
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h2 className="mb-2 text-sm font-semibold text-slate-500">{title}</h2>
      {children}
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-400">
            {head.map((h) => (
              <th key={h} className="px-4 py-2 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-slate-50 last:border-0">
              {r.map((c, j) => (
                <td key={j} className="px-4 py-2">{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Loader() {
  return (
    <div className="flex h-32 items-center justify-center">
      <Spinner className="h-6 w-6 text-brand-600" />
    </div>
  );
}
