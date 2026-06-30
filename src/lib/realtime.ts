'use client';

import { useEffect, useRef } from 'react';
import { API_URL, tokenStore } from './api';

type Handler = (event: { type: string; payload: any; at: string }) => void;

/**
 * Subscribe to backend Server-Sent Events. Reconnects automatically.
 * `onEvent` fires for every domain event (attendance, payments, etc.).
 */
export function useRealtime(onEvent: Handler, enabled = true) {
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;

  useEffect(() => {
    if (!enabled) return;
    const token = tokenStore.access;
    if (!token) return;

    let es: EventSource | null = null;
    let closed = false;

    const connect = () => {
      if (closed) return;
      es = new EventSource(`${API_URL}/events?token=${encodeURIComponent(token)}`);
      const types = [
        'attendance.marked', 'payment.recorded', 'member.created', 'member.updated',
        'membership.created', 'membership.expired', 'expense.recorded', 'income.recorded',
        'inventory.updated', 'dashboard.invalidated',
      ];
      for (const t of types) {
        es.addEventListener(t, (e) => {
          try {
            handlerRef.current(JSON.parse((e as MessageEvent).data));
          } catch {
            /* ignore malformed */
          }
        });
      }
      es.onerror = () => {
        es?.close();
        if (!closed) setTimeout(connect, 5000);
      };
    };
    connect();

    return () => {
      closed = true;
      es?.close();
    };
  }, [enabled]);
}
