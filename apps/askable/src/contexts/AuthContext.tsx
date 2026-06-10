"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

export interface TenantOption {
  id: string;
  /** Domain URL shown in the side menu (cosmetic label). */
  label: string;
  subtitle?: string;
}

interface User {
  id: string;
  email: string;
  name: string;
  tenantId: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  tenants: TenantOption[];
  loading: boolean;
  login: (email: string, password: string, name?: string) => Promise<boolean>;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
  getAuthHeaders: () => Record<string, string>;
  refreshTenants: () => Promise<void>;
  switchTenant: (tenantId: string) => Promise<void>;
  updateUserTenant: (tenantId: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function persistUserTenant(tenantId: string) {
  try {
    const authData = localStorage.getItem('auth');
    if (!authData) return;
    const parsed = JSON.parse(authData);
    if (parsed.user) {
      parsed.user.tenantId = tenantId;
      localStorage.setItem('auth', JSON.stringify(parsed));
    }
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [tenants, setTenants] = useState<TenantOption[]>([]);
  const [loading, setLoading] = useState(true);

  const getAuthHeaders = useCallback(() => {
    const authData = localStorage.getItem('auth');
    if (!authData) {
      return {};
    }

    try {
      const data = JSON.parse(authData);
      if (data.session?.access_token) {
        return {
          Authorization: `Bearer ${data.session.access_token}`,
        };
      }
    } catch {
      // ignore
    }

    return {};
  }, []);

  const refreshTenants = useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setTenants([]);
      return;
    }

    try {
      const res = await fetch('/api/askable/admin/tenants', { headers });
      if (!res.ok) return;
      const data = await res.json();
      const list: TenantOption[] = (data.tenants ?? []).map(
        (t: { id: string; domain?: string; label: string; subtitle?: string }) => ({
          id: t.id,
          label: t.domain ?? t.label,
          subtitle: t.subtitle,
        }),
      );
      setTenants(list);
    } catch {
      setTenants([]);
    }
  }, [getAuthHeaders]);

  const checkSession = useCallback(async () => {
    try {
      const authData = localStorage.getItem('auth');
      if (!authData) {
        setLoading(false);
        return;
      }

      const { session } = JSON.parse(authData);
      if (!session?.access_token) {
        localStorage.removeItem('auth');
        setUser(null);
        setTenants([]);
        setLoading(false);
        return;
      }

      const response = await fetch('/api/auth/session', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        persistUserTenant(data.user.tenantId);
      } else {
        localStorage.removeItem('auth');
        setUser(null);
        setTenants([]);
      }
    } catch {
      localStorage.removeItem('auth');
      setUser(null);
      setTenants([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const switchTenant = useCallback(
    async (tenantId: string) => {
      const headers = getAuthHeaders();
      if (!headers.Authorization) return;

      const res = await fetch('/api/askable/admin/tenants', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'set-active', tenantId }),
      });
      if (!res.ok) return;

      setUser((prev) => (prev ? { ...prev, tenantId } : prev));
      persistUserTenant(tenantId);
      await refreshTenants();
    },
    [getAuthHeaders, refreshTenants],
  );

  const updateUserTenant = useCallback((tenantId: string) => {
    setUser((prev) => (prev ? { ...prev, tenantId } : prev));
    persistUserTenant(tenantId);
  }, []);

  const login = async (email: string, password: string, name?: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, name }),
      });

      const data = await response.json();

      if (response.ok) {
        if (!data.session?.access_token) {
          throw new Error(
            data.error ||
              'Sign-in succeeded but no session was issued. Confirm your email or contact support.',
          );
        }
        localStorage.setItem('auth', JSON.stringify(data));
        setUser(data.user);
        return true;
      }
      throw new Error(data.error || 'Login failed');
    } catch (error) {
      if (error instanceof Error) {
        throw error;
      }
      return false;
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    } finally {
      localStorage.removeItem('auth');
      setUser(null);
      setTenants([]);
    }
  };

  useEffect(() => {
    checkSession();
  }, [checkSession]);

  useEffect(() => {
    if (user?.id) {
      void refreshTenants();
    }
  }, [user?.id, refreshTenants]);

  return (
    <AuthContext.Provider
      value={{
        user,
        tenants,
        loading,
        login,
        logout,
        checkSession,
        getAuthHeaders,
        refreshTenants,
        switchTenant,
        updateUserTenant,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
