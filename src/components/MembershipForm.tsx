'use client';

import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { swrFetcher } from '@/lib/api';
import { Plan } from '@/lib/types';
import { money } from '@/lib/format';
import { Button, Field, Input, Select } from './ui';

const METHODS = ['cash', 'card', 'bank_transfer', 'jazzcash', 'easypaisa', 'other'];

export function MembershipForm({
  onSubmit,
  isRenew = false,
  submitLabel = 'Create Membership',
}: {
  onSubmit: (payload: any) => Promise<void>;
  isRenew?: boolean;
  submitLabel?: string;
}) {
  const { data: plans } = useSWR<Plan[]>('/plans?activeOnly=true', swrFetcher);
  const [planId, setPlanId] = useState('');
  const [discount, setDiscount] = useState('');
  const [startDate, setStartDate] = useState('');
  const [includeReg, setIncludeReg] = useState(!isRenew);
  const [payNow, setPayNow] = useState(true);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('cash');
  const [submitting, setSubmitting] = useState(false);

  const plan = useMemo(() => plans?.find((p) => p.id === planId), [plans, planId]);
  const total = useMemo(() => {
    if (!plan) return 0;
    const reg = includeReg ? Number(plan.registration_fee) : 0;
    return Math.max(0, Number(plan.price) + reg - (Number(discount) || 0));
  }, [plan, includeReg, discount]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planId) return;
    setSubmitting(true);
    try {
      const payload: any = { planId };
      if (!isRenew) payload.includeRegistration = includeReg;
      if (discount) payload.discount = Number(discount);
      if (startDate && !isRenew) payload.startDate = startDate;
      if (payNow && amount) {
        payload.initialPayment = { amount: Number(amount), method };
      }
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <Field label="Plan *">
        <Select value={planId} onChange={(e) => setPlanId(e.target.value)} required>
          <option value="">Select a plan</option>
          {plans?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {money(p.price)} ({p.duration_days} days)
            </option>
          ))}
        </Select>
      </Field>

      {!isRenew && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start Date">
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </Field>
          <Field label="Discount">
            <Input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </Field>
        </div>
      )}
      {isRenew && (
        <Field label="Discount">
          <Input type="number" min="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </Field>
      )}

      {!isRenew && plan && Number(plan.registration_fee) > 0 && (
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={includeReg} onChange={(e) => setIncludeReg(e.target.checked)} />
          Include registration fee ({money(plan.registration_fee)})
        </label>
      )}

      {plan && (
        <div className="rounded-lg bg-brand-50 px-4 py-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">Invoice Total</span>
            <span className="font-bold text-brand-800">{money(total)}</span>
          </div>
        </div>
      )}

      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input type="checkbox" checked={payNow} onChange={(e) => setPayNow(e.target.checked)} />
        Record a payment now
      </label>

      {payNow && (
        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount">
            <Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={String(total)} />
          </Field>
          <Field label="Method">
            <Select value={method} onChange={(e) => setMethod(e.target.value)}>
              {METHODS.map((m) => (
                <option key={m} value={m}>{m.replace('_', ' ')}</option>
              ))}
            </Select>
          </Field>
        </div>
      )}

      <Button type="submit" loading={submitting} disabled={!planId} className="w-full">
        {submitLabel}
      </Button>
    </form>
  );
}
