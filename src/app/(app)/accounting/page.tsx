'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { api, apiWithMeta } from '@/lib/api';
import { money, formatDate } from '@/lib/format';
import { Badge, Button, Field, Input, PageHeader, Select, Spinner, EmptyState, Textarea } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';

const INCOME_CATS = ['membership', 'registration', 'personal_training', 'supplement', 'other'];
const EXPENSE_CATS = ['rent', 'salaries', 'electricity', 'maintenance', 'internet', 'cleaning', 'equipment', 'marketing', 'miscellaneous'];

function useList(kind: 'income' | 'expenses') {
  return useSWR<{ rows: any[]; sum: number }>(`/accounting/${kind}?pageSize=50`, async (p: string) => {
    const r = await apiWithMeta<any[]>(p);
    return { rows: r.data, sum: Number((r.meta as any)?.sum ?? 0) };
  });
}

export default function AccountingPage() {
  const { can } = useAuth();
  const toast = useToast();
  const [tab, setTab] = useState<'income' | 'expenses'>('income');
  const [showAdd, setShowAdd] = useState(false);

  const income = useList('income');
  const expenses = useList('expenses');
  const active = tab === 'income' ? income : expenses;

  const canAdd = tab === 'income' ? can('income.create') : can('expenses.create');

  return (
    <div>
      <PageHeader
        title="Accounting"
        subtitle="Income and expense ledger"
        action={canAdd && <Button onClick={() => setShowAdd(true)}>+ Add {tab === 'income' ? 'Income' : 'Expense'}</Button>}
      />

      <div className="mb-4 flex gap-2">
        {(['income', 'expenses'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${tab === t ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="card mb-4 p-4">
        <p className="text-xs uppercase text-slate-400">Total {tab} (recent)</p>
        <p className={`text-2xl font-bold ${tab === 'income' ? 'text-brand-700' : 'text-amber-600'}`}>{money(active.data?.sum ?? 0)}</p>
      </div>

      {!active.data ? (
        <div className="flex h-40 items-center justify-center"><Spinner className="h-7 w-7 text-brand-600" /></div>
      ) : active.data.rows.length === 0 ? (
        <EmptyState title={`No ${tab} recorded`} />
      ) : (
        <div className="card divide-y divide-slate-100">
          {active.data.rows.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium capitalize">{(r.category as string).replace('_', ' ')}</p>
                <p className="text-xs text-slate-400">
                  {tab === 'income' ? r.source || r.description || '-' : r.vendor || r.description || '-'} ·{' '}
                  {formatDate(tab === 'income' ? r.received_at : r.spent_at)}
                </p>
              </div>
              <span className="font-semibold">{money(r.amount)}</span>
            </div>
          ))}
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title={`Add ${tab === 'income' ? 'Income' : 'Expense'}`}>
        {tab === 'income' ? (
          <RecordForm
            categories={INCOME_CATS}
            extraLabel="Source"
            onSubmit={async (payload) => {
              await api('/accounting/income', { method: 'POST', body: payload });
              toast.success('Income recorded');
              setShowAdd(false);
              income.mutate();
            }}
          />
        ) : (
          <RecordForm
            categories={EXPENSE_CATS}
            extraLabel="Vendor"
            extraKey="vendor"
            onSubmit={async (payload) => {
              await api('/accounting/expenses', { method: 'POST', body: payload });
              toast.success('Expense recorded');
              setShowAdd(false);
              expenses.mutate();
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function RecordForm({
  categories,
  extraLabel,
  extraKey = 'source',
  onSubmit,
}: {
  categories: string[];
  extraLabel: string;
  extraKey?: string;
  onSubmit: (payload: any) => Promise<void>;
}) {
  const toast = useToast();
  const [category, setCategory] = useState(categories[0]);
  const [amount, setAmount] = useState('');
  const [extra, setExtra] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: any = { category, amount: Number(amount) };
      if (extra.trim()) payload[extraKey] = extra.trim();
      if (description.trim()) payload.description = description.trim();
      await onSubmit(payload);
    } catch (err: any) {
      toast.error(err.message ?? 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Category">
        <Select value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>{c.replace('_', ' ')}</option>
          ))}
        </Select>
      </Field>
      <Field label="Amount">
        <Input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      </Field>
      <Field label={extraLabel}>
        <Input value={extra} onChange={(e) => setExtra(e.target.value)} />
      </Field>
      <Field label="Description">
        <Textarea value={description} onChange={(e) => setDescription(e.target.value)} />
      </Field>
      <Button type="submit" loading={submitting} className="w-full">Save</Button>
    </form>
  );
}
