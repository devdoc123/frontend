'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { swrFetcher } from '@/lib/api';
import { Button, Field, Input, Select, Textarea } from './ui';

export interface MemberFormValues {
  fullName: string;
  fatherName?: string;
  phone: string;
  emergencyContact?: string;
  gender?: string;
  dateOfBirth?: string;
  joiningDate?: string;
  heightCm?: number;
  weightKg?: number;
  goal?: string;
  medicalNotes?: string;
  notes?: string;
  trainerId?: string | null;
}

export function MemberForm({
  initial,
  onSubmit,
  submitLabel = 'Save',
}: {
  initial?: Partial<MemberFormValues>;
  onSubmit: (values: MemberFormValues) => Promise<void>;
  submitLabel?: string;
}) {
  const { data: trainers } = useSWR<{ id: string; full_name: string }[]>('/trainers', swrFetcher);
  const [values, setValues] = useState<MemberFormValues>({
    fullName: initial?.fullName ?? '',
    fatherName: initial?.fatherName ?? '',
    phone: initial?.phone ?? '',
    emergencyContact: initial?.emergencyContact ?? '',
    gender: initial?.gender ?? '',
    dateOfBirth: initial?.dateOfBirth ?? '',
    joiningDate: initial?.joiningDate ?? '',
    heightCm: initial?.heightCm,
    weightKg: initial?.weightKg,
    goal: initial?.goal ?? '',
    medicalNotes: initial?.medicalNotes ?? '',
    notes: initial?.notes ?? '',
    trainerId: initial?.trainerId ?? '',
  });
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof MemberFormValues, v: any) => setValues((s) => ({ ...s, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload: MemberFormValues = {
        fullName: values.fullName.trim(),
        phone: values.phone.trim(),
      };
      const optional: (keyof MemberFormValues)[] = [
        'fatherName', 'emergencyContact', 'gender', 'dateOfBirth', 'joiningDate', 'goal', 'medicalNotes', 'notes',
      ];
      for (const k of optional) {
        const v = (values[k] as string)?.trim?.();
        if (v) (payload as any)[k] = v;
      }
      if (values.heightCm) payload.heightCm = Number(values.heightCm);
      if (values.weightKg) payload.weightKg = Number(values.weightKg);
      payload.trainerId = values.trainerId ? values.trainerId : null;
      await onSubmit(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Full Name *">
          <Input value={values.fullName} onChange={(e) => set('fullName', e.target.value)} required />
        </Field>
        <Field label="Father Name">
          <Input value={values.fatherName} onChange={(e) => set('fatherName', e.target.value)} />
        </Field>
        <Field label="Phone *">
          <Input value={values.phone} onChange={(e) => set('phone', e.target.value)} placeholder="03001234567" required inputMode="tel" />
        </Field>
        <Field label="Emergency Contact">
          <Input value={values.emergencyContact} onChange={(e) => set('emergencyContact', e.target.value)} inputMode="tel" />
        </Field>
        <Field label="Gender">
          <Select value={values.gender} onChange={(e) => set('gender', e.target.value)}>
            <option value="">Select</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Date of Birth">
          <Input type="date" value={values.dateOfBirth} onChange={(e) => set('dateOfBirth', e.target.value)} />
        </Field>
        <Field label="Joining Date">
          <Input type="date" value={values.joiningDate} onChange={(e) => set('joiningDate', e.target.value)} />
        </Field>
        <Field label="Assigned Trainer">
          <Select value={values.trainerId ?? ''} onChange={(e) => set('trainerId', e.target.value)}>
            <option value="">None</option>
            {trainers?.map((t) => (
              <option key={t.id} value={t.id}>{t.full_name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Height (cm)">
          <Input type="number" step="0.1" value={values.heightCm ?? ''} onChange={(e) => set('heightCm', e.target.value)} />
        </Field>
        <Field label="Weight (kg)">
          <Input type="number" step="0.1" value={values.weightKg ?? ''} onChange={(e) => set('weightKg', e.target.value)} />
        </Field>
      </div>
      <Field label="Goal">
        <Input value={values.goal} onChange={(e) => set('goal', e.target.value)} placeholder="Weight loss, muscle gain..." />
      </Field>
      <Field label="Medical Notes">
        <Textarea value={values.medicalNotes} onChange={(e) => set('medicalNotes', e.target.value)} />
      </Field>
      <Field label="Notes">
        <Textarea value={values.notes} onChange={(e) => set('notes', e.target.value)} />
      </Field>
      <Button type="submit" loading={submitting} className="w-full">{submitLabel}</Button>
    </form>
  );
}
