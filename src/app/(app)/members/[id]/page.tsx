'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import useSWR from 'swr';
import { api, swrFetcher } from '@/lib/api';
import { Member, Invoice } from '@/lib/types';
import { money, formatDate, formatDateTime, membershipBadge } from '@/lib/format';
import { Badge, Button, PageHeader, Spinner, EmptyState } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { MemberForm } from '@/components/MemberForm';
import { MembershipForm } from '@/components/MembershipForm';
import { PaymentForm } from '@/components/PaymentForm';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';

interface Ledger {
  member: Member;
  memberships: any[];
  invoices: Invoice[];
  payments: any[];
  outstanding: number;
}

export default function MemberDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const { can } = useAuth();

  const { data: member, mutate: mutateMember } = useSWR<Member>(`/members/${id}`, swrFetcher);
  const { data: ledger, mutate: mutateLedger } = useSWR<Ledger>(`/billing/members/${id}/ledger`, swrFetcher);
  const { data: attendance } = useSWR<any[]>(`/attendance/member/${id}`, swrFetcher);

  const [modal, setModal] = useState<null | 'edit' | 'membership' | 'renew'>(null);
  const [payInvoice, setPayInvoice] = useState<Invoice | null>(null);

  if (!member) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner className="h-8 w-8 text-brand-600" />
      </div>
    );
  }

  const badge = membershipBadge(member.membership_state);
  const refresh = () => {
    mutateMember();
    mutateLedger();
  };

  const markAttendance = async () => {
    try {
      const res = await api<{ duplicate: boolean }>('/attendance', { method: 'POST', body: { memberId: id } });
      toast.success(res.duplicate ? 'Already marked today' : 'Attendance marked');
    } catch (e: any) {
      toast.error(e.message ?? 'Could not mark attendance');
    }
  };

  const createMembership = async (payload: any) => {
    try {
      await api('/billing/memberships', { method: 'POST', body: { ...payload, memberId: id } });
      toast.success('Membership created');
      setModal(null);
      refresh();
    } catch (e: any) {
      toast.error(e.message ?? 'Failed');
      throw e;
    }
  };

  const renew = async (payload: any) => {
    try {
      await api(`/billing/members/${id}/renew`, { method: 'POST', body: payload });
      toast.success('Membership renewed');
      setModal(null);
      refresh();
    } catch (e: any) {
      toast.error(e.message ?? 'Failed');
      throw e;
    }
  };

  const recordPayment = async (payload: any) => {
    if (!payInvoice) return;
    try {
      await api(`/billing/invoices/${payInvoice.id}/payments`, { method: 'POST', body: payload });
      toast.success('Payment recorded');
      setPayInvoice(null);
      refresh();
    } catch (e: any) {
      toast.error(e.message ?? 'Failed');
      throw e;
    }
  };

  const editMember = async (values: any) => {
    try {
      await api(`/members/${id}`, { method: 'PATCH', body: values });
      toast.success('Member updated');
      setModal(null);
      refresh();
    } catch (e: any) {
      toast.error(e.message ?? 'Failed');
      throw e;
    }
  };

  const sendReminder = async (invoiceId: string) => {
    try {
      const r = await api<{ whatsappLink: string; message: string; memberId: string }>(`/reminders/invoice/${invoiceId}`);
      window.open(r.whatsappLink, '_blank');
      api('/reminders/log', {
        method: 'POST',
        body: { invoiceId, memberId: r.memberId, reminderType: 'manual', message: r.message },
      }).catch(() => {});
    } catch (e: any) {
      toast.error(e.message ?? 'Failed');
    }
  };

  return (
    <div>
      <button onClick={() => router.back()} className="mb-3 text-sm text-slate-500">&larr; Back</button>
      <PageHeader
        title={member.full_name}
        subtitle={`${member.member_code} · ${member.phone}`}
        action={
          <div className="flex gap-2">
            {can('members.update') && <Button variant="secondary" onClick={() => setModal('edit')}>Edit</Button>}
            {can('attendance.mark') && <Button onClick={markAttendance}>Mark Attendance</Button>}
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Left column: profile + membership */}
        <div className="space-y-4 lg:col-span-1">
          <div className="card p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Membership</h3>
              <Badge className={badge.className}>{badge.label}</Badge>
            </div>
            {member.plan_name ? (
              <dl className="space-y-1 text-sm">
                <Row label="Plan" value={member.plan_name} />
                <Row label="Start" value={formatDate(member.membership_start)} />
                <Row label="End" value={formatDate(member.membership_end)} />
              </dl>
            ) : (
              <p className="text-sm text-slate-400">No active membership.</p>
            )}
            <div className="mt-3 flex gap-2">
              {can('memberships.create') && (
                <Button variant="secondary" className="flex-1" onClick={() => setModal('membership')}>New</Button>
              )}
              {can('memberships.renew') && member.plan_name && (
                <Button className="flex-1" onClick={() => setModal('renew')}>Renew</Button>
              )}
            </div>
          </div>

          <div className="card p-4">
            <h3 className="mb-3 font-semibold">Profile</h3>
            <dl className="space-y-1 text-sm">
              <Row label="Father" value={member.father_name ?? '-'} />
              <Row label="Gender" value={member.gender ?? '-'} />
              <Row label="DOB" value={formatDate(member.date_of_birth)} />
              <Row label="Joined" value={formatDate(member.joining_date)} />
              <Row label="Trainer" value={member.trainer_name ?? '-'} />
              <Row label="Height" value={member.height_cm ? `${member.height_cm} cm` : '-'} />
              <Row label="Weight" value={member.weight_kg ? `${member.weight_kg} kg` : '-'} />
              <Row label="Goal" value={member.goal ?? '-'} />
              <Row label="Emergency" value={member.emergency_contact ?? '-'} />
            </dl>
            {member.medical_notes && (
              <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">⚕ {member.medical_notes}</p>
            )}
          </div>
        </div>

        {/* Right column: billing + attendance */}
        <div className="space-y-4 lg:col-span-2">
          {can('payments.read') && ledger && (
            <div className="card p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold">Invoices</h3>
                {ledger.outstanding > 0 && (
                  <span className="text-sm font-semibold text-amber-600">Due: {money(ledger.outstanding)}</span>
                )}
              </div>
              {!ledger.invoices.length ? (
                <p className="text-sm text-slate-400">No invoices yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {ledger.invoices.map((inv) => (
                    <div key={inv.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{inv.invoice_number}</p>
                        <p className="text-xs text-slate-400">
                          Due {formatDate(inv.due_date)} · {money(inv.amount_paid)} / {money(inv.total_amount)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          className={
                            inv.status === 'paid'
                              ? 'bg-brand-100 text-brand-800'
                              : inv.status === 'partial'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-700'
                          }
                        >
                          {inv.status}
                        </Badge>
                        {Number(inv.balance) > 0 && can('payments.create') && (
                          <Button variant="secondary" onClick={() => setPayInvoice(inv)}>Pay</Button>
                        )}
                        {Number(inv.balance) > 0 && (
                          <button onClick={() => sendReminder(inv.id)} className="text-xs font-semibold text-green-600">WA</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {ledger && ledger.payments.length > 0 && can('payments.read') && (
            <div className="card p-4">
              <h3 className="mb-3 font-semibold">Payment History</h3>
              <div className="divide-y divide-slate-100">
                {ledger.payments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between py-2 text-sm">
                    <div>
                      <p className="font-medium">{money(p.amount)}</p>
                      <p className="text-xs text-slate-400">{p.receipt_number} · {p.method.replace('_', ' ')}</p>
                    </div>
                    <span className="text-xs text-slate-400">{formatDateTime(p.paid_at)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card p-4">
            <h3 className="mb-3 font-semibold">Recent Attendance</h3>
            {!attendance?.length ? (
              <EmptyState title="No attendance records" />
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {attendance.slice(0, 40).map((a) => (
                  <span key={a.id} className="rounded-md bg-brand-50 px-2 py-1 text-xs text-brand-700">
                    {formatDate(a.attend_date)}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Modal open={modal === 'edit'} onClose={() => setModal(null)} title="Edit Member">
        <MemberForm
          submitLabel="Save Changes"
          onSubmit={editMember}
          initial={{
            fullName: member.full_name,
            fatherName: member.father_name ?? '',
            phone: member.phone,
            emergencyContact: member.emergency_contact ?? '',
            gender: member.gender ?? '',
            dateOfBirth: member.date_of_birth?.slice(0, 10) ?? '',
            joiningDate: member.joining_date?.slice(0, 10) ?? '',
            heightCm: member.height_cm ? Number(member.height_cm) : undefined,
            weightKg: member.weight_kg ? Number(member.weight_kg) : undefined,
            goal: member.goal ?? '',
            medicalNotes: member.medical_notes ?? '',
            notes: member.notes ?? '',
            trainerId: member.trainer_id,
          }}
        />
      </Modal>

      <Modal open={modal === 'membership'} onClose={() => setModal(null)} title="New Membership">
        <MembershipForm onSubmit={createMembership} />
      </Modal>

      <Modal open={modal === 'renew'} onClose={() => setModal(null)} title="Renew Membership">
        <MembershipForm onSubmit={renew} isRenew submitLabel="Renew" />
      </Modal>

      <Modal open={!!payInvoice} onClose={() => setPayInvoice(null)} title="Record Payment">
        {payInvoice && <PaymentForm balance={Number(payInvoice.balance)} onSubmit={recordPayment} />}
      </Modal>
    </div>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-2">
      <dt className="text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-700">{value}</dd>
    </div>
  );
}
