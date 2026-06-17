'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { GenticQueryTraceRow } from '@/lib/gentic/observability/types';

export function useQueryTracesOps(limit = 25) {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [traces, setTraces] = React.useState<GenticQueryTraceRow[]>([]);
  const [loading, setLoading] = React.useState(true);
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
      const response = await fetch(
        `/api/gentic/admin/observability/query-traces?limit=${limit}`,
        { headers },
      );
      const json = (await response.json()) as {
        success?: boolean;
        traces?: GenticQueryTraceRow[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(json.error ?? `Request failed (${response.status})`);
      }
      setTraces(json.traces ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setTraces([]);
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, limit]);

  React.useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  return {
    authLoading,
    traces,
    loading,
    error,
    refresh,
    hasAuth: Boolean(getAuthHeaders().Authorization),
  };
}
