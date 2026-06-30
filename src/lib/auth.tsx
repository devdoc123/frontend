'use client';

import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { api, tokenStore } from './api';
import { setCurrency } from './format';
import { AuthUser } from './types';

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  can: (permission: string) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const loadMe = useCallback(async () => {
    if (!tokenStore.access) {
      setLoading(false);
      return;
    }
    try {
      const me = await api<AuthUser>('/auth/me');
      setUser(me);
      // sync currency from settings (best-effort)
      api<{ currency: string }>('/settings').then((s) => setCurrency(s.currency)).catch(() => {});
    } catch {
      tokenStore.clear();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api<{ accessToken: string; refreshToken: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: { email, password },
      retry: false,
    });
    tokenStore.set(result.accessToken, result.refreshToken);
    setUser(result.user);
    api<{ currency: string }>('/settings').then((s) => setCurrency(s.currency)).catch(() => {});
  }, []);

  const logout = useCallback(() => {
    const refreshToken = tokenStore.refresh;
    if (refreshToken) api('/auth/logout', { method: 'POST', body: { refreshToken }, retry: false }).catch(() => {});
    tokenStore.clear();
    setUser(null);
    router.push('/login');
  }, [router]);

  const can = useCallback(
    (permission: string) => !!user && user.permissions.includes(permission),
    [user]
  );

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, can }}>{children}</AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
