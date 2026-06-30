'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { api, swrFetcher, API_URL, tokenStore } from '@/lib/api';
import { money, formatDate, formatDateTime } from '@/lib/format';
import { Plan } from '@/lib/types';
import { Badge, Button, Field, Input, PageHeader, Select, Spinner, EmptyState } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';

const TABS = ['users', 'plans', 'gym', 'audit'] as const;
type Tab = (typeof TABS)[number];

export default function SettingsPage() {
  const { can } = useAuth();
  const [tab, setTab] = useState<Tab>(can('users.manage') ? 'users' : 'plans');

  const available = TABS.filter((t) => {
    if (t === 'users' || t === 'audit') return can('users.manage');
    if (t === 'plans') return can('plans.manage');
    if (t === 'gym') return can('settings.manage');
    return false;
  });

  return (
    <div>
      <PageHeader title="Settings" subtitle="Configuration & administration" />
      <div className="mb-4 flex flex-wrap gap-2">
        {available.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-sm font-medium capitalize ${tab === t ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 border border-slate-200'}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'users' && <UsersTab />}
      {tab === 'plans' && <PlansTab />}
      {tab === 'gym' && <GymTab />}
      {tab === 'audit' && <AuditTab />}
    </div>
  );
}

/* ---------------- Users ---------------- */
const ROLES = ['owner', 'manager', 'receptionist', 'accountant', 'trainer'];

function UsersTab() {
  const toast = useToast();
  const { data: users, mutate } = useSWR<any[]>('/users', swrFetcher);
  const [showAdd, setShowAdd] = useState(false);

  const toggle = async (u: any) => {
    try {
      await api(`/users/${u.id}/${u.is_active ? 'disable' : 'enable'}`, { method: 'POST' });
      toast.success(u.is_active ? 'User disabled' : 'User enabled');
      mutate();
    } catch (e: any) {
      toast.error(e.message ?? 'Failed');
    }
  };

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => setShowAdd(true)}>+ New User</Button>
      </div>
      {!users ? (
        <Loader />
      ) : (
        <div className="card divide-y divide-slate-100">
          {users.map((u) => (
            <div key={u.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium">{u.full_name}</p>
                <p className="text-xs text-slate-400">{u.email} · <span className="capitalize">{u.role}</span></p>
              </div>
              <div className="flex items-center gap-2">
                <Badge className={u.is_active ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-500'}>
                  {u.is_active ? 'Active' : 'Disabled'}
                </Badge>
                <Button variant="secondary" onClick={() => toggle(u)}>{u.is_active ? 'Disable' : 'Enable'}</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New User">
        <NewUserForm
          onSubmit={async (payload) => {
            try {
              await api('/users', { method: 'POST', body: payload });
              toast.success('User created');
              setShowAdd(false);
              mutate();
            } catch (e: any) {
              toast.error(e.message ?? 'Failed');
            }
          }}
        />
      </Modal>
    </div>
  );
}

function NewUserForm({ onSubmit }: { onSubmit: (p: any) => Promise<void> }) {
  const [v, setV] = useState({ fullName: '', email: '', password: '', role: 'receptionist', phone: '', commissionRate: '' });
  const [submitting, setSubmitting] = useState(false);
  const set = (k: string, val: string) => setV((s) => ({ ...s, [k]: val }));
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
          const payload: any = { fullName: v.fullName.trim(), email: v.email.trim(), password: v.password, role: v.role };
          if (v.phone.trim()) payload.phone = v.phone.trim();
          if (v.role === 'trainer' && v.commissionRate) payload.commissionRate = Number(v.commissionRate);
          await onSubmit(payload);
        } finally {
          setSubmitting(false);
        }
      }}
      className="space-y-3"
    >
      <Field label="Full Name *"><Input value={v.fullName} onChange={(e) => set('fullName', e.target.value)} required /></Field>
      <Field label="Email *"><Input type="email" value={v.email} onChange={(e) => set('email', e.target.value)} required /></Field>
      <Field label="Password * (min 8 chars)"><Input type="password" value={v.password} onChange={(e) => set('password', e.target.value)} required minLength={8} /></Field>
      <Field label="Role">
        <Select value={v.role} onChange={(e) => set('role', e.target.value)}>
          {ROLES.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}
        </Select>
      </Field>
      <Field label="Phone"><Input value={v.phone} onChange={(e) => set('phone', e.target.value)} /></Field>
      {v.role === 'trainer' && (
        <Field label="Commission Rate (%)"><Input type="number" min="0" max="100" value={v.commissionRate} onChange={(e) => set('commissionRate', e.target.value)} /></Field>
      )}
      <Button type="submit" loading={submitting} className="w-full">Create User</Button>
    </form>
  );
}

/* ---------------- Plans ---------------- */
function PlansTab() {
  const toast = useToast();
  const { data: plans, mutate } = useSWR<Plan[]>('/plans', swrFetcher);
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => setShowAdd(true)}>+ New Plan</Button>
      </div>
      {!plans ? (
        <Loader />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {plans.map((p) => (
            <div key={p.id} className="card p-4">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{p.name}</p>
                <Badge className={p.is_active ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-500'}>
                  {p.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
              <p className="mt-1 text-2xl font-bold">{money(p.price)}</p>
              <p className="text-xs text-slate-400">{p.duration_days} days · reg {money(p.registration_fee)} · grace {p.grace_period_days}d</p>
            </div>
          ))}
        </div>
      )}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Plan">
        <NewPlanForm
          onSubmit={async (payload) => {
            try {
              await api('/plans', { method: 'POST', body: payload });
              toast.success('Plan created');
              setShowAdd(false);
              mutate();
            } catch (e: any) {
              toast.error(e.message ?? 'Failed');
            }
          }}
        />
      </Modal>
    </div>
  );
}

function NewPlanForm({ onSubmit }: { onSubmit: (p: any) => Promise<void> }) {
  const [v, setV] = useState({ name: '', durationDays: '30', price: '', registrationFee: '0', gracePeriodDays: '5' });
  const [submitting, setSubmitting] = useState(false);
  const set = (k: string, val: string) => setV((s) => ({ ...s, [k]: val }));
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
          await onSubmit({
            name: v.name.trim(),
            durationDays: Number(v.durationDays),
            price: Number(v.price),
            registrationFee: Number(v.registrationFee),
            gracePeriodDays: Number(v.gracePeriodDays),
          });
        } finally {
          setSubmitting(false);
        }
      }}
      className="space-y-3"
    >
      <Field label="Name *"><Input value={v.name} onChange={(e) => set('name', e.target.value)} required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Duration (days)"><Input type="number" value={v.durationDays} onChange={(e) => set('durationDays', e.target.value)} /></Field>
        <Field label="Price"><Input type="number" value={v.price} onChange={(e) => set('price', e.target.value)} required /></Field>
        <Field label="Registration Fee"><Input type="number" value={v.registrationFee} onChange={(e) => set('registrationFee', e.target.value)} /></Field>
        <Field label="Grace (days)"><Input type="number" value={v.gracePeriodDays} onChange={(e) => set('gracePeriodDays', e.target.value)} /></Field>
      </div>
      <Button type="submit" loading={submitting} className="w-full">Create Plan</Button>
    </form>
  );
}

/* ---------------- Gym settings ---------------- */
function GymTab() {
  const toast = useToast();
  const { data, mutate } = useSWR<any>('/settings', swrFetcher);
  const [form, setForm] = useState<any>(null);
  const v = form ?? data;
  const { can } = useAuth();

  if (!v) return <Loader />;
  const set = (k: string, val: any) => setForm({ ...v, [k]: val });

  const save = async () => {
    try {
      await api('/settings', {
        method: 'PATCH',
        body: {
          gymName: v.gym_name,
          address: v.address,
          phone: v.phone,
          currency: v.currency,
          defaultGracePeriodDays: Number(v.default_grace_period_days),
          reminderTemplate: v.reminder_template,
        },
      });
      toast.success('Settings saved');
      mutate();
    } catch (e: any) {
      toast.error(e.message ?? 'Failed');
    }
  };

  const download = async (dataset: string) => {
    const res = await fetch(`${API_URL}/export/${dataset}.csv`, {
      headers: { Authorization: `Bearer ${tokenStore.access}` },
    });
    if (!res.ok) {
      toast.error('Export failed');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${dataset}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-lg space-y-3">
      <div className="card space-y-3 p-4">
        <Field label="Gym Name"><Input value={v.gym_name ?? ''} onChange={(e) => set('gym_name', e.target.value)} /></Field>
        <Field label="Address"><Input value={v.address ?? ''} onChange={(e) => set('address', e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Phone"><Input value={v.phone ?? ''} onChange={(e) => set('phone', e.target.value)} /></Field>
          <Field label="Currency"><Input value={v.currency ?? ''} onChange={(e) => set('currency', e.target.value)} /></Field>
        </div>
        <Field label="Default Grace Period (days)">
          <Input type="number" value={v.default_grace_period_days ?? 0} onChange={(e) => set('default_grace_period_days', e.target.value)} />
        </Field>
        <Field label="Reminder Template">
          <textarea className="input" rows={3} value={v.reminder_template ?? ''} onChange={(e) => set('reminder_template', e.target.value)} />
        </Field>
        <p className="text-xs text-slate-400">Variables: {'{name} {amount} {currency} {due_date} {status} {gym}'}</p>
        <Button onClick={save} className="w-full">Save Settings</Button>
      </div>

      {can('data.export') && (
        <div className="card p-4">
          <h3 className="mb-2 font-semibold">Export Data (CSV)</h3>
          <div className="flex flex-wrap gap-2">
            {['members', 'payments', 'invoices', 'income', 'expenses', 'attendance', 'memberships'].map((d) => (
              <Button key={d} variant="secondary" onClick={() => download(d)} className="capitalize">{d}</Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- Audit ---------------- */
function AuditTab() {
  const { data } = useSWR<any[]>('/audit?pageSize=100', (p: string) => swrFetcher(p));
  if (!data) return <Loader />;
  if (!data.length) return <EmptyState title="No audit entries yet" />;
  return (
    <div className="card divide-y divide-slate-100">
      {data.map((a) => (
        <div key={a.id} className="px-4 py-2.5 text-sm">
          <div className="flex items-center justify-between">
            <span className="font-medium">{a.action}</span>
            <span className="text-xs text-slate-400">{formatDateTime(a.created_at)}</span>
          </div>
          <p className="text-xs text-slate-400">
            {a.actor_name ?? 'system'} {a.description ? `· ${a.description}` : ''}
          </p>
        </div>
      ))}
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
