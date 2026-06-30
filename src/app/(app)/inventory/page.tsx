'use client';

import { useState } from 'react';
import useSWR from 'swr';
import { api, swrFetcher } from '@/lib/api';
import { money } from '@/lib/format';
import { Badge, Button, Field, Input, PageHeader, Spinner, EmptyState } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { useToast } from '@/components/Toast';
import { useAuth } from '@/lib/auth';

interface Item {
  id: string;
  name: string;
  sku: string | null;
  category: string | null;
  quantity: number;
  unit_price: string;
  cost_price: string;
  reorder_level: number;
}

export default function InventoryPage() {
  const { can } = useAuth();
  const toast = useToast();
  const { data: items, mutate } = useSWR<Item[]>('/inventory?activeOnly=true', swrFetcher);
  const [showAdd, setShowAdd] = useState(false);
  const [action, setAction] = useState<{ item: Item; type: 'sell' | 'purchase' } | null>(null);

  const manage = can('inventory.manage');

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle="Supplements & stock"
        action={manage && <Button onClick={() => setShowAdd(true)}>+ New Item</Button>}
      />

      {!items ? (
        <div className="flex h-40 items-center justify-center"><Spinner className="h-7 w-7 text-brand-600" /></div>
      ) : items.length === 0 ? (
        <EmptyState title="No inventory items" hint="Add supplements or merchandise to track stock and sales." />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((it) => {
            const low = it.quantity <= it.reorder_level;
            return (
              <div key={it.id} className="card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{it.name}</p>
                    <p className="text-xs text-slate-400">{it.category ?? 'Uncategorised'} · {money(it.unit_price)}</p>
                  </div>
                  {low && <Badge className="bg-red-100 text-red-700">Low</Badge>}
                </div>
                <p className="mt-2 text-2xl font-bold">{it.quantity} <span className="text-sm font-normal text-slate-400">in stock</span></p>
                {manage && (
                  <div className="mt-3 flex gap-2">
                    <Button variant="secondary" className="flex-1" onClick={() => setAction({ item: it, type: 'purchase' })}>Restock</Button>
                    <Button className="flex-1" onClick={() => setAction({ item: it, type: 'sell' })}>Sell</Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="New Inventory Item">
        <AddItemForm
          onSubmit={async (payload) => {
            try {
              await api('/inventory', { method: 'POST', body: payload });
              toast.success('Item added');
              setShowAdd(false);
              mutate();
            } catch (e: any) {
              toast.error(e.message ?? 'Failed');
            }
          }}
        />
      </Modal>

      <Modal open={!!action} onClose={() => setAction(null)} title={action?.type === 'sell' ? `Sell ${action?.item.name}` : `Restock ${action?.item.name}`}>
        {action && (
          <StockForm
            type={action.type}
            defaultPrice={action.type === 'sell' ? Number(action.item.unit_price) : Number(action.item.cost_price)}
            onSubmit={async (payload) => {
              try {
                await api(`/inventory/${action.item.id}/${action.type}`, { method: 'POST', body: payload });
                toast.success(action.type === 'sell' ? 'Sale recorded' : 'Stock added');
                setAction(null);
                mutate();
              } catch (e: any) {
                toast.error(e.message ?? 'Failed');
              }
            }}
          />
        )}
      </Modal>
    </div>
  );
}

function AddItemForm({ onSubmit }: { onSubmit: (p: any) => Promise<void> }) {
  const [v, setV] = useState({ name: '', category: '', quantity: '0', unitPrice: '0', costPrice: '0', reorderLevel: '0' });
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
            category: v.category.trim() || undefined,
            quantity: Number(v.quantity),
            unitPrice: Number(v.unitPrice),
            costPrice: Number(v.costPrice),
            reorderLevel: Number(v.reorderLevel),
          });
        } finally {
          setSubmitting(false);
        }
      }}
      className="space-y-3"
    >
      <Field label="Name *"><Input value={v.name} onChange={(e) => set('name', e.target.value)} required /></Field>
      <Field label="Category"><Input value={v.category} onChange={(e) => set('category', e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantity"><Input type="number" value={v.quantity} onChange={(e) => set('quantity', e.target.value)} /></Field>
        <Field label="Reorder Level"><Input type="number" value={v.reorderLevel} onChange={(e) => set('reorderLevel', e.target.value)} /></Field>
        <Field label="Sale Price"><Input type="number" value={v.unitPrice} onChange={(e) => set('unitPrice', e.target.value)} /></Field>
        <Field label="Cost Price"><Input type="number" value={v.costPrice} onChange={(e) => set('costPrice', e.target.value)} /></Field>
      </div>
      <Button type="submit" loading={submitting} className="w-full">Add Item</Button>
    </form>
  );
}

function StockForm({ type, defaultPrice, onSubmit }: { type: 'sell' | 'purchase'; defaultPrice: number; onSubmit: (p: any) => Promise<void> }) {
  const [quantity, setQuantity] = useState('1');
  const [unitPrice, setUnitPrice] = useState(String(defaultPrice));
  const [submitting, setSubmitting] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setSubmitting(true);
        try {
          await onSubmit({ quantity: Number(quantity), unitPrice: Number(unitPrice) });
        } finally {
          setSubmitting(false);
        }
      }}
      className="space-y-3"
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Quantity"><Input type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} required /></Field>
        <Field label="Unit Price"><Input type="number" min="0" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} /></Field>
      </div>
      <Button type="submit" loading={submitting} className="w-full">{type === 'sell' ? 'Record Sale' : 'Add Stock'}</Button>
    </form>
  );
}
