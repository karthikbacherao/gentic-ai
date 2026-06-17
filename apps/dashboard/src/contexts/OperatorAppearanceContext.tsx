'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { DEFAULT_GENTIC_OPERATOR_SETTINGS } from '@/lib/gentic/settings/defaults';
import { fetchOperatorSettings } from '@/lib/gentic/settings/admin-client';
import type { GenticOperatorSettings } from '@/lib/gentic/settings/types';

type OperatorAppearanceContextValue = {
  settings: GenticOperatorSettings;
  loading: boolean;
  refresh: () => Promise<void>;
};

const OperatorAppearanceContext = React.createContext<OperatorAppearanceContextValue | null>(
  null,
);

export function OperatorAppearanceProvider({ children }: { children: React.ReactNode }) {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [settings, setSettings] = React.useState<GenticOperatorSettings>(
    DEFAULT_GENTIC_OPERATOR_SETTINGS,
  );
  const [loading, setLoading] = React.useState(true);

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      setSettings(await fetchOperatorSettings(headers));
    } catch {
      setSettings(DEFAULT_GENTIC_OPERATOR_SETTINGS);
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) {
      void refresh();
    }
  }, [authLoading, refresh]);

  const value = React.useMemo(
    () => ({ settings, loading, refresh }),
    [settings, loading, refresh],
  );

  return (
    <OperatorAppearanceContext.Provider value={value}>
      {children}
    </OperatorAppearanceContext.Provider>
  );
}

export function useOperatorAppearance(): OperatorAppearanceContextValue {
  const ctx = React.useContext(OperatorAppearanceContext);
  if (!ctx) {
    throw new Error('useOperatorAppearance must be used within OperatorAppearanceProvider');
  }
  return ctx;
}

export function useOperatorAppearanceOptional(): OperatorAppearanceContextValue | null {
  return React.useContext(OperatorAppearanceContext);
}
