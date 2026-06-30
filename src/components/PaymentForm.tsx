'use client';

import { useState } from 'react';
import { money } from '@/lib/format';
import { Button, Field, Input, Select } from './ui';

const METHODS = ['cash', 'card', 'bank_transfer', 'jazzcash', 'easypaisa', 'other'];

export function PaymentForm({
  balance,
  onSubmit,
}: {
  balance: number;
  onSubmit: (payload: { amount: number; method: string; reference?: string; note?: string }) => Promise<void>;
}) {
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState('cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSubmit({
        amount: Number(amount),
        method,
        reference: reference.trim() || undefined,
        note: note.trim() || undefined,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <p className="text-sm text-slate-500">
        Outstanding balance: <span className="font-semibold text-slate-800">{money(balance)}</span>
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount">
          <Input type="number" min="1" max={balance} value={amount} onChange={(e) => setAmount(e.target.value)} required />
        </Field>
        <Field label="Method">
          <Select value={method} onChange={(e) => setMethod(e.target.value)}>
            {METHODS.map((m) => (
              <option key={m} value={m}>{m.replace('_', ' ')}</option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Reference (optional)">
        <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Transaction ID" />
      </Field>
      <Field label="Note (optional)">
        <Input value={note} onChange={(e) => setNote(e.target.value)} />
      </Field>
      <Button type="submit" loading={submitting} className="w-full">Record Payment</Button>
    </form>
  );
}
