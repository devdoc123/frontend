'use client';

import Link from 'next/link';
import useSWR from 'swr';
import { swrFetcher } from '@/lib/api';
import { Member } from '@/lib/types';
import { membershipBadge, formatDate } from '@/lib/format';
import { Badge, PageHeader, Spinner, EmptyState } from '@/components/ui';

export default function TrainerPage() {
  const { data: members } = useSWR<Member[]>('/trainers/me/members', swrFetcher);

  return (
    <div>
      <PageHeader title="My Members" subtitle="Members assigned to you" />
      {!members ? (
        <div className="flex h-40 items-center justify-center"><Spinner className="h-7 w-7 text-brand-600" /></div>
      ) : members.length === 0 ? (
        <EmptyState title="No members assigned yet" />
      ) : (
        <div className="card divide-y divide-slate-100">
          {members.map((m) => {
            const badge = membershipBadge(m.membership_state);
            return (
              <Link key={m.id} href={`/members/${m.id}`} className="flex items-center justify-between px-4 py-3 hover:bg-slate-50">
                <div>
                  <p className="font-semibold">{m.full_name}</p>
                  <p className="text-xs text-slate-400">{m.member_code} · Goal: {m.goal ?? '-'}</p>
                </div>
                <div className="text-right">
                  <Badge className={badge.className}>{badge.label}</Badge>
                  {m.membership_end && <p className="mt-1 text-xs text-slate-400">till {formatDate(m.membership_end)}</p>}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
