'use client';

import { useEffect, useState } from 'react';
import useSWR from 'swr';
import { api, swrFetcher } from '@/lib/api';
import { useRealtime } from '@/lib/realtime';
import { Member } from '@/lib/types';
import { membershipBadge, formatDateTime } from '@/lib/format';
import { Badge, Button, Input, PageHeader, Spinner, EmptyState } from '@/components/ui';
import { useToast } from '@/components/Toast';

export default function AttendancePage() {
  const toast = useToast();
  const [term, setTerm] = useState('');
  const [results, setResults] = useState<Member[]>([]);
  const [searching, setSearching] = useState(false);
  const [marking, setMarking] = useState<string | null>(null);

  const { data: todays, mutate } = useSWR<any[]>('/attendance', swrFetcher, { refreshInterval: 30000 });
  useRealtime((e) => {
    if (e.type === 'attendance.marked') mutate();
  });

  // debounced live search (<100ms cached server-side)
  useEffect(() => {
    if (term.trim().length < 1) {
      setResults([]);
      return;
    }
    setSearching(true);
    const handle = setTimeout(async () => {
      try {
        const res = await api<{ members: Member[] }>(`/search?q=${encodeURIComponent(term.trim())}&limit=12`);
        setResults(res.members);
      } catch {
        setResults([]);
      } finally {
        setSearching(false);
      }
    }, 200);
    return () => clearTimeout(handle);
  }, [term]);

  const mark = async (member: Member) => {
    setMarking(member.id);
    try {
      const res = await api<{ duplicate: boolean }>('/attendance', { method: 'POST', body: { memberId: member.id } });
      toast.success(res.duplicate ? `${member.full_name}: already marked today` : `${member.full_name} checked in`);
      mutate();
    } catch (e: any) {
      toast.error(e.message ?? 'Could not mark attendance');
    } finally {
      setMarking(null);
    }
  };

  return (
    <div>
      <PageHeader title="Attendance" subtitle="Search a member and mark check-in" />

      <Input
        autoFocus
        placeholder="Search name, phone or member ID"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        className="text-base"
      />

      {term && (
        <div className="card mt-3 divide-y divide-slate-100">
          {searching && results.length === 0 ? (
            <div className="flex justify-center py-6">
              <Spinner className="h-6 w-6 text-brand-600" />
            </div>
          ) : results.length === 0 ? (
            <EmptyState title="No matches" />
          ) : (
            results.map((m) => {
              const badge = membershipBadge(m.membership_state);
              const blocked = m.membership_state === 'expired' || m.membership_state === 'none';
              return (
                <div key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{m.full_name}</p>
                    <p className="text-xs text-slate-400">{m.member_code} · {m.phone}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={badge.className}>{badge.label}</Badge>
                    <Button
                      onClick={() => mark(m)}
                      loading={marking === m.id}
                      variant={blocked ? 'secondary' : 'primary'}
                    >
                      Mark
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      <div className="mt-6">
        <h2 className="mb-2 text-sm font-semibold text-slate-500">
          Today&apos;s Check-ins {todays ? `(${todays.length})` : ''}
        </h2>
        {!todays ? (
          <div className="flex justify-center py-6">
            <Spinner className="h-6 w-6 text-brand-600" />
          </div>
        ) : todays.length === 0 ? (
          <EmptyState title="No check-ins yet today" />
        ) : (
          <div className="card divide-y divide-slate-100">
            {todays.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <div>
                  <p className="font-medium">{a.full_name}</p>
                  <p className="text-xs text-slate-400">{a.member_code}</p>
                </div>
                <span className="text-xs text-slate-400">{formatDateTime(a.check_in_at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
