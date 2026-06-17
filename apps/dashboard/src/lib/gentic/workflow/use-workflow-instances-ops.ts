'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  genticAdminFetch,
  genticWorkflowInstancePath,
  genticWorkflowInstancesListPath,
} from '@/lib/gentic/admin/workflow-fetch';
import type { WorkflowInstanceRow } from './types';

export function useWorkflowInstancesOps(options?: {
  defaultStatus?: string;
  transitionTypes?: string[];
}) {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [instances, setInstances] = React.useState<WorkflowInstanceRow[]>([]);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = React.useState<WorkflowInstanceRow | null>(null);
  const [statusFilter, setStatusFilter] = React.useState(options?.defaultStatus ?? '');
  const [loading, setLoading] = React.useState(true);
  const [detailLoading, setDetailLoading] = React.useState(false);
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
      const json = await genticAdminFetch<{ instances: WorkflowInstanceRow[] }>(
        genticWorkflowInstancesListPath({
          status: statusFilter || undefined,
          limit: 50,
        }),
        headers,
      );
      let rows = json.instances ?? [];
      if (options?.transitionTypes?.length) {
        const types = new Set(options.transitionTypes);
        rows = rows.filter((row) =>
          row.transitions.some((t) => types.has(t.type)),
        );
      }
      setInstances(rows);
      if (rows.length > 0) {
        setSelectedId((prev) => prev ?? rows[0]!.id);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load instances');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, options?.transitionTypes, statusFilter]);

  React.useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  React.useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;

    let cancelled = false;
    setDetailLoading(true);
    void genticAdminFetch<{ instance: WorkflowInstanceRow }>(
      genticWorkflowInstancePath(selectedId),
      headers,
    )
      .then((json) => {
        if (!cancelled) setSelectedDetail(json.instance ?? null);
      })
      .catch((e) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load instance detail');
        }
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [getAuthHeaders, selectedId]);

  return {
    authLoading,
    instances,
    selectedId,
    setSelectedId,
    selectedDetail,
    statusFilter,
    setStatusFilter,
    loading,
    detailLoading,
    error,
    refresh,
  };
}
