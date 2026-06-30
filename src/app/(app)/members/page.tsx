'use client';

import { useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { api, apiWithMeta } from '@/lib/api';
import { Member, Paginated } from '@/lib/types';
import { membershipBadge, formatDate } from '@/lib/format';
import { Badge, Button, Input, PageHeader, Select, Spinner, EmptyState } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { MemberForm } from '@/components/MemberForm';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';

function useMembers(search: string, state: string, page: number) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (state) params.set('membershipState', state);
  params.set('page', String(page));
  params.set('pageSize', '20');
  return useSWR<Paginated<Member>>(`/members?${params.toString()}`, (p: string) =>
    apiWithMeta<Member[]>(p).then((r) => ({ data: r.data, meta: r.meta as any }))
  );
}

export default function MembersPage() {
  const { can } = useAuth();
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);

  const { data, isLoading, mutate } = useMembers(search, state, page);

  const create = async (values: any) => {
    try {
      await api('/members', { method: 'POST', body: values });
      toast.success('Member created');
      setShowCreate(false);
      mutate();
    } catch (e: any) {
      toast.error(e.message ?? 'Failed to create member');
      throw e;
    }
  };

  return (
    <div>
      <PageHeader
        title="Members"
        subtitle={data?.meta ? `${data.meta.total} total` : undefined}
        action={can('members.create') && <Button onClick={() => setShowCreate(true)}>+ New Member</Button>}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <Input
          placeholder="Search name, phone or member ID"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <Select
          value={state}
          onChange={(e) => {
            setState(e.target.value);
            setPage(1);
          }}
          className="sm:w-48"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="grace">In Grace</option>
          <option value="expired">Expired</option>
          <option value="none">No Plan</option>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center">
          <Spinner className="h-7 w-7 text-brand-600" />
        </div>
      ) : !data?.data.length ? (
        <EmptyState title="No members found" hint="Try a different search or add a new member." />
      ) : (
        <div className="card divide-y divide-slate-100">
          {data.data.map((m) => {
            const badge = membershipBadge(m.membership_state);
            return (
              <Link key={m.id} href={`/members/${m.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-800">{m.full_name}</p>
                  <p className="text-xs text-slate-400">
                    {m.member_code} · {m.phone}
                  </p>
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

      {data?.meta && data.meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between">
          <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </Button>
          <span className="text-sm text-slate-500">
            Page {data.meta.page} of {data.meta.totalPages}
          </span>
          <Button variant="secondary" disabled={page >= data.meta.totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </Button>
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Member">
        <MemberForm onSubmit={create} submitLabel="Create Member" />
      </Modal>
    </div>
  );
}
