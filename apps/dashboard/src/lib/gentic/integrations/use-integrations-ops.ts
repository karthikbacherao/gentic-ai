'use client';

import * as React from 'react';
import type { IntegrationScopingBundle } from '@repo/integrations/admin';
import { PHASE1_OPERATION_IDS } from '@repo/integrations/ops/ids';
import { useAuth } from '@/contexts/AuthContext';
import type { ConnectionListItem } from '@/lib/gentic/integrations/connection-dto';
import type { IntegrationSyncStateRow } from '@/lib/gentic/integrations/sync-state-dto';
import {
  createConnection,
  fetchScopingBundles,
  getConnectionDetail,
  listConnections,
  listSyncStates,
  rotateConnectionKey,
  saveProfile,
  softDeleteConnection,
} from '@/lib/gentic/integrations/admin-client';
import {
  connectionSecretFieldMeta,
  PHASE1_ADMIN_VENDORS,
} from '@/lib/gentic/integrations/vendor-meta';

export const DEFAULT_PROFILE_JSON = JSON.stringify(
  {
    connectorVersion: '',
    cron: '0 */6 * * *',
    timeZone: 'UTC',
    dedupeKeyTemplate: null,
    opConfigs: [
      {
        opId: 'crm.contacts.read',
        fieldMap: { email: 'email', firstName: 'firstname', lastName: 'lastname' },
      },
      {
        opId: 'crm.contacts.update',
        fieldMap: {},
        writeAllowlist: ['callSummary', 'callNotes', 'disposition'],
      },
    ],
  },
  null,
  2,
);

export { PHASE1_OPERATION_IDS };

export function useIntegrationsOps(initialVendor = 'hubspot') {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [connections, setConnections] = React.useState<ConnectionListItem[]>([]);
  const [syncStates, setSyncStates] = React.useState<IntegrationSyncStateRow[]>([]);
  const [syncStatesLoading, setSyncStatesLoading] = React.useState(true);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [newVendor, setNewVendor] = React.useState(initialVendor);
  const [newDisplayName, setNewDisplayName] = React.useState('');
  const [newApiKey, setNewApiKey] = React.useState('');
  const [scopingBundles, setScopingBundles] = React.useState<IntegrationScopingBundle[]>([]);
  const [creating, setCreating] = React.useState(false);
  const [rotateKey, setRotateKey] = React.useState('');
  const [profileJson, setProfileJson] = React.useState(DEFAULT_PROFILE_JSON);
  const [profileHash, setProfileHash] = React.useState<string | null>(null);
  const [savingProfile, setSavingProfile] = React.useState(false);

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [rows, states] = await Promise.all([
        listConnections(headers),
        listSyncStates(headers).catch(() => [] as IntegrationSyncStateRow[]),
      ]);
      setConnections(rows);
      setSyncStates(states);
      setSelectedId((prev) => prev ?? rows[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
      setSyncStatesLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (authLoading) return;
    void refresh();
  }, [authLoading, refresh]);

  React.useEffect(() => {
    const headers = getAuthHeaders();
    if (!headers.Authorization || !newVendor) {
      setScopingBundles([]);
      return;
    }
    fetchScopingBundles(headers, newVendor)
      .then((data) => setScopingBundles(data.bundles))
      .catch(() => setScopingBundles([]));
  }, [getAuthHeaders, newVendor]);

  const selected = React.useMemo(
    () => connections.find((c) => c.id === selectedId) ?? null,
    [connections, selectedId],
  );

  const loadSelectedDetail = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization || !selectedId) return;
    try {
      const detail = await getConnectionDetail(headers, selectedId);
      setProfileHash(detail.profileContentHash);
      if (detail.profile) {
        setProfileJson(
          JSON.stringify(
            {
              connectorVersion: detail.profile.connectorVersion,
              cron: detail.profile.cron,
              timeZone: detail.profile.timeZone,
              dedupeKeyTemplate: detail.profile.dedupeKeyTemplate,
              opConfigs: detail.profile.opConfigs,
            },
            null,
            2,
          ),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [getAuthHeaders, selectedId]);

  React.useEffect(() => {
    void loadSelectedDetail();
  }, [loadSelectedDetail]);

  const handleCreate = async () => {
    const headers = getAuthHeaders();
    if (!newApiKey.trim()) {
      setError(connectionSecretFieldMeta(newVendor).requiredError);
      return false;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await createConnection(headers, {
        vendor: newVendor,
        displayName: newDisplayName || undefined,
        apiKey: newApiKey,
      });
      setNewApiKey('');
      setConnections((prev) => [created, ...prev]);
      setSelectedId(created.id);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setCreating(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!selectedId) return false;
    const headers = getAuthHeaders();
    setSavingProfile(true);
    setError(null);
    try {
      const parsed = JSON.parse(profileJson) as {
        connectorVersion: string;
        cron?: string | null;
        timeZone?: string | null;
        dedupeKeyTemplate?: string | null;
        opConfigs: Array<{
          opId: string;
          fieldMap?: Record<string, unknown>;
          filters?: Record<string, unknown> | null;
          writeAllowlist?: string[] | null;
        }>;
      };
      const result = await saveProfile(headers, selectedId, parsed);
      setProfileHash(result.profileContentHash);
      await refresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRotate = async () => {
    if (!selectedId || !rotateKey.trim()) return false;
    const headers = getAuthHeaders();
    setError(null);
    try {
      await rotateConnectionKey(headers, selectedId, rotateKey);
      setRotateKey('');
      await refresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const handleSoftDelete = async () => {
    if (!selectedId) return false;
    if (!window.confirm('Soft-delete this connection? Runs will fail closed.')) return false;
    const headers = getAuthHeaders();
    try {
      await softDeleteConnection(headers, selectedId);
      setSelectedId(null);
      await refresh();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      return false;
    }
  };

  const hasAuth = Boolean(getAuthHeaders().Authorization);

  return {
    authLoading,
    hasAuth,
    connections,
    syncStates,
    syncStatesLoading,
    selected,
    selectedId,
    setSelectedId,
    loading,
    error,
    setError,
    newVendor,
    setNewVendor,
    newDisplayName,
    setNewDisplayName,
    newApiKey,
    setNewApiKey,
    scopingBundles,
    creating,
    rotateKey,
    setRotateKey,
    profileJson,
    setProfileJson,
    profileHash,
    savingProfile,
    refresh,
    handleCreate,
    handleSaveProfile,
    handleRotate,
    handleSoftDelete,
    vendors: PHASE1_ADMIN_VENDORS,
  };
}
