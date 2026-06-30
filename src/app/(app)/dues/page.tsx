'use client';

import { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { api, swrFetcher } from '@/lib/api';
import { money, formatDate, daysUntil } from '@/lib/format';
import { Badge, Button, PageHeader, Spinner, EmptyState } from '@/components/ui';
import { useToast } from '@/components/Toast';

interface Reminder {
  invoiceId: string;
  memberId: string;
  memberName: string;
  memberCode: string;
  phone: string;
  balance: number;
  dueDate: string;
  status: string;
  reminderType: string;
  message: string;
  whatsappLink: string;
}

interface Due {
  id: string;
  invoice_number: string;
  member_id: string;
  full_name: string;
  phone: string;
  balance: string;
  due_date: string;
  status: string;
}

export default function DuesPage() {
  const toast = useToast();
  const [tab, setTab] = useState<'reminders' | 'all'>('reminders');

  const { data: reminders } = useSWR<Reminder[]>('/reminders/pending', swrFetcher, { refreshInterval: 120000 });
  const { data: dues } = useSWR<Due[]>('/billing/dues?pageSize=100', (p: string) => swrFetcher(p));

  const send = async (r: Reminder) => {
    window.open(r.whatsappLink, '_blank');
    api('/reminders/log', {
      method: 'POST',
      body: { invoiceId: r.invoiceId, memberId: r.memberId, reminderType: r.reminderType, message: r.message },
    }).catch(() => {});
    toast.success('Opening WhatsApp...');
  };

  return (
    <div>
      <PageHeader title="Dues & Reminders" subtitle="Outstanding payments and WhatsApp follow-ups" />

      <div className="mb-4 flex gap-2">
        <button
          onClick={() => setTab('reminders')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === 'reminders' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          Due Reminders {reminders ? `(${reminders.length})` : ''}
        </button>
        <button
          onClick={() => setTab('all')}
          className={`rounded-lg px-4 py-2 text-sm font-medium ${tab === 'all' ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
        >
          All Outstanding {dues ? `(${dues.length})` : ''}
        </button>
      </div>

      {tab === 'reminders' ? (
        !reminders ? (
          <Loader />
        ) : reminders.length === 0 ? (
          <EmptyState title="No reminders due today" hint="Reminders appear 3 days before, on, and 3 & 7 days after the due date." />
        ) : (
          <div className="card divide-y divide-slate-100">
            {reminders.map((r) => (
              <div key={r.invoiceId} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <Link href={`/members/${r.memberId}`} className="truncate font-semibold hover:underline">
                    {r.memberName}
                  </Link>
                  <p className="text-xs text-slate-400">
                    {money(r.balance)} · due {formatDate(r.dueDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    className={
                      r.status === 'overdue' ? 'bg-red-100 text-red-700' : r.status === 'due today' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                    }
                  >
                    {r.status}
                  </Badge>
                  <Button onClick={() => send(r)} className="bg-green-600 hover:bg-green-700">WhatsApp</Button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : !dues ? (
        <Loader />
      ) : dues.length === 0 ? (
        <EmptyState title="No outstanding dues" />
      ) : (
        <div className="card divide-y divide-slate-100">
          {dues.map((d) => {
            const dleft = daysUntil(d.due_date);
            return (
              <Link key={d.id} href={`/members/${d.member_id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{d.full_name}</p>
                  <p className="text-xs text-slate-400">{d.invoice_number} · due {formatDate(d.due_date)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-amber-600">{money(d.balance)}</p>
                  <p className="text-xs text-slate-400">{dleft !== null && dleft < 0 ? `${-dleft}d overdue` : dleft === 0 ? 'due today' : `in ${dleft}d`}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Loader() {
  return (
    <div className="flex h-40 items-center justify-center">
      <Spinner className="h-7 w-7 text-brand-600" />
    </div>
  );
}
