'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useOperatorAppearanceOptional } from '@/contexts/OperatorAppearanceContext';
import { DEFAULT_GENTIC_OPERATOR_SETTINGS } from '@/lib/gentic/settings/defaults';
import {
  fetchOperatorSettings,
  saveOperatorSettings,
} from '@/lib/gentic/settings/admin-client';
import type { GenticOperatorSettings } from '@/lib/gentic/settings/types';

export function useSettingsOps() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const appearance = useOperatorAppearanceOptional();
  const [settings, setSettings] = React.useState<GenticOperatorSettings>(
    DEFAULT_GENTIC_OPERATOR_SETTINGS,
  );
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOperatorSettings(headers);
      setSettings(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) {
      void refresh();
    }
  }, [authLoading, refresh]);

  const updateField = React.useCallback(
    <K extends keyof GenticOperatorSettings>(key: K, value: GenticOperatorSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const save = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const data = await saveOperatorSettings(headers, settings);
      setSettings(data);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
      await appearance?.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }, [getAuthHeaders, settings, appearance]);

  return {
    authLoading,
    loading,
    saving,
    saved,
    error,
    settings,
    updateField,
    save,
    refresh,
  };
}
