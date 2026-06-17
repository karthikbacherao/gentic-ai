'use client';

import * as React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  fetchActivityLogs,
  fetchAuditFeed,
  fetchBilling,
  fetchObservabilitySummary,
  fetchPiiSummary,
  fetchWidgetAnalytics,
} from '@/lib/gentic/observability/admin-client';
import type {
  GenticActivityLogEntry,
  GenticAuditEntry,
  GenticBillingSummary,
  GenticObservabilitySummary,
  GenticPiiSummary,
  GenticWidgetAnalyticsEvent,
  GenticWidgetEventSummary,
} from '@/lib/gentic/observability/types';

const emptySummary: GenticObservabilitySummary = {
  activityLast7d: 0,
  widgetEventsLast7d: 0,
  sessionStartsLast7d: 0,
  integrationAuditsLast7d: 0,
  billingCostLast30d: 0,
  totalRedactions: 0,
};

export function useObservabilitySummary() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [summary, setSummary] = React.useState<GenticObservabilitySummary>(emptySummary);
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
      setSummary(await fetchObservabilitySummary(headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) void refresh();
  }, [authLoading, refresh]);

  return { authLoading, loading, error, summary, refresh };
}

export function useActivityOps(agentId?: string) {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [activity, setActivity] = React.useState<GenticActivityLogEntry[]>([]);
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
      setActivity(await fetchActivityLogs(headers, { agentId }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, agentId]);

  React.useEffect(() => {
    if (!authLoading) void refresh();
  }, [authLoading, refresh]);

  return { authLoading, loading, error, activity, refresh };
}

export function useWidgetAnalyticsOps() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [events, setEvents] = React.useState<GenticWidgetAnalyticsEvent[]>([]);
  const [summary, setSummary] = React.useState<GenticWidgetEventSummary[]>([]);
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
      const data = await fetchWidgetAnalytics(headers);
      setEvents(data.events);
      setSummary(data.summary);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) void refresh();
  }, [authLoading, refresh]);

  return { authLoading, loading, error, events, summary, refresh };
}

export function useAuditOps() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [entries, setEntries] = React.useState<GenticAuditEntry[]>([]);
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
      setEntries(await fetchAuditFeed(headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) void refresh();
  }, [authLoading, refresh]);

  return { authLoading, loading, error, entries, refresh };
}

export function usePiiOps() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [summary, setSummary] = React.useState<GenticPiiSummary | null>(null);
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
      setSummary(await fetchPiiSummary(headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) void refresh();
  }, [authLoading, refresh]);

  return { authLoading, loading, error, summary, refresh };
}

const emptyBilling: GenticBillingSummary = {
  totalCost: 0,
  totalTokens: 0,
  completedCount: 0,
  failedCount: 0,
  rows: [],
};

export function useBillingOps() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [billing, setBilling] = React.useState<GenticBillingSummary>(emptyBilling);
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
      setBilling(await fetchBilling(headers));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) void refresh();
  }, [authLoading, refresh]);

  return { authLoading, loading, error, billing, refresh };
}
