'use client';

import useSWR from 'swr';
import { swrFetcher } from '@/lib/api';
import { useRealtime } from '@/lib/realtime';
import { money } from '@/lib/format';
import { DashboardSummary } from '@/lib/types';
import { StatCard } from '@/components/StatCard';
import { ChartCard, LineTrend, BarTrend, Donut } from '@/components/Charts';
import { PageHeader, Spinner } from '@/components/ui';
import { useAuth } from '@/lib/auth';

interface Charts {
  revenueTrend: { label: string; value: number }[];
  attendanceTrend: { label: string; value: number }[];
  membershipGrowth: { label: string; value: number }[];
  expenseDistribution: { label: string; value: number }[];
}

export default function DashboardPage() {
  const { can } = useAuth();
  const { data: summary, mutate: mutateSummary } = useSWR<DashboardSummary>('/dashboard/summary', swrFetcher, {
    refreshInterval: 60000,
  });
  const { data: charts, mutate: mutateCharts } = useSWR<Charts>('/dashboard/charts', swrFetcher, {
    refreshInterval: 120000,
  });

  useRealtime(() => {
    mutateSummary();
    mutateCharts();
  });

  if (!summary) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const canFinance = can('reports.financial') || can('accounting.read');

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Live overview of your gym" />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        <StatCard label="Active Members" value={summary.activeMembers} tone="positive" />
        <StatCard label="Expired Members" value={summary.expiredMembers} tone="negative" />
        <StatCard label="Attendance Today" value={summary.attendanceToday} />
        <StatCard label="New This Month" value={summary.newMembersThisMonth} />
        {canFinance && <StatCard label="Revenue Today" value={money(summary.revenueToday)} />}
        {canFinance && <StatCard label="Revenue (Month)" value={money(summary.revenueThisMonth)} tone="positive" />}
        {canFinance && <StatCard label="Expenses (Month)" value={money(summary.expensesThisMonth)} tone="warning" />}
        {canFinance && (
          <StatCard
            label="Profit (Month)"
            value={money(summary.profitThisMonth)}
            tone={summary.profitThisMonth >= 0 ? 'positive' : 'negative'}
          />
        )}
        <StatCard label="Outstanding Dues" value={money(summary.outstandingDues)} tone="warning" />
        <StatCard label="Due This Week" value={summary.dueThisWeek} hint="invoices" />
        <StatCard label="Total Members" value={summary.totalMembers} />
      </div>

      {charts && (
        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {canFinance && (
            <ChartCard title="Revenue Trend (12 months)">
              <LineTrend data={charts.revenueTrend} />
            </ChartCard>
          )}
          <ChartCard title="Attendance (30 days)">
            <BarTrend data={charts.attendanceTrend} />
          </ChartCard>
          <ChartCard title="Membership Growth (12 months)">
            <BarTrend data={charts.membershipGrowth} />
          </ChartCard>
          {canFinance && (
            <ChartCard title="Expense Distribution (this month)">
              <Donut data={charts.expenseDistribution} />
            </ChartCard>
          )}
        </div>
      )}
    </div>
  );
}
