"use client";

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import type { IntegrationScopingBundle } from '@repo/integrations/admin';
import { PHASE1_OPERATION_IDS } from '@repo/integrations/ops/ids';
import { useAuth } from '@/contexts/AuthContext';
import {
  createConnection,
  fetchScopingBundles,
  getConnectionDetail,
  listConnections,
  rotateConnectionKey,
  saveProfile,
  softDeleteConnection,
} from '@/lib/integrations/admin-client';
import type { ConnectionListItem } from '@/lib/integrations/connection-dto';
import {
  connectionSecretFieldMeta,
  PHASE1_ADMIN_VENDORS,
} from '@/lib/integrations/vendor-meta';

const DEFAULT_PROFILE_JSON = JSON.stringify(
  {
    connectorVersion: ``,
    cron: `0 */6 * * *`,
    timeZone: `UTC`,
    dedupeKeyTemplate: null,
    opConfigs: [
      {
        opId: `crm.contacts.read`,
        fieldMap: { email: `email`, firstName: `firstname`, lastName: `lastname` },
      },
      {
        opId: `crm.contacts.update`,
        fieldMap: {},
        writeAllowlist: [`callSummary`, `callNotes`, `disposition`],
      },
    ],
  },
  null,
  2,
);

export default function AskableAdminIntegrationsPage() {
  const { user, getAuthHeaders } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const [authHeaders, setAuthHeaders] = React.useState<Record<string, string>>(
    {},
  );
  const [hasAuth, setHasAuth] = React.useState(false);
  const [connections, setConnections] = React.useState<ConnectionListItem[]>(
    [],
  );
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [newVendor, setNewVendor] = React.useState(`hubspot`);
  const [newDisplayName, setNewDisplayName] = React.useState(``);
  const [newApiKey, setNewApiKey] = React.useState(``);
  const [scopingBundles, setScopingBundles] = React.useState<
    IntegrationScopingBundle[]
  >([]);
  const [creating, setCreating] = React.useState(false);

  const [rotateKey, setRotateKey] = React.useState(``);
  const [profileJson, setProfileJson] = React.useState(DEFAULT_PROFILE_JSON);
  const [profileHash, setProfileHash] = React.useState<string | null>(null);
  const [savingProfile, setSavingProfile] = React.useState(false);

  React.useEffect(() => {
    try {
      const headers = getAuthHeaders();
      const hasAny = headers && Object.keys(headers).length > 0;
      setAuthHeaders(hasAny ? headers : {});
      setHasAuth(hasAny);
    } catch {
      setAuthHeaders({});
      setHasAuth(false);
    }
  }, [getAuthHeaders]);

  const loadConnections = React.useCallback(async () => {
    if (!hasAuth) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const rows = await listConnections(authHeaders);
      setConnections(rows);
      if (rows.length > 0 && !selectedId) {
        setSelectedId(rows[0]?.id ?? null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, [authHeaders, hasAuth, selectedId]);

  React.useEffect(() => {
    setSelectedId(null);
    loadConnections();
  }, [loadConnections, activeTenantId]);

  React.useEffect(() => {
    if (!hasAuth || !newVendor) {
      setScopingBundles([]);
      return;
    }
    fetchScopingBundles(authHeaders, newVendor)
      .then((data) => setScopingBundles(data.bundles))
      .catch(() => setScopingBundles([]));
  }, [authHeaders, hasAuth, newVendor]);

  const selected = React.useMemo(
    () => connections.find((c) => c.id === selectedId) ?? null,
    [connections, selectedId],
  );

  const newSecretField = React.useMemo(
    () => connectionSecretFieldMeta(newVendor),
    [newVendor],
  );

  const rotateSecretField = React.useMemo(
    () => connectionSecretFieldMeta(selected?.vendor ?? `hubspot`),
    [selected?.vendor],
  );

  const loadSelectedDetail = React.useCallback(async () => {
    if (!hasAuth || !selectedId) {
      return;
    }
    try {
      const detail = await getConnectionDetail(authHeaders, selectedId);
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
  }, [authHeaders, hasAuth, selectedId]);

  React.useEffect(() => {
    loadSelectedDetail();
  }, [loadSelectedDetail]);

  const handleCreate = async () => {
    if (!newApiKey.trim()) {
      setError(connectionSecretFieldMeta(newVendor).requiredError);
      return;
    }
    setCreating(true);
    setError(null);
    try {
      const created = await createConnection(authHeaders, {
        vendor: newVendor,
        displayName: newDisplayName || undefined,
        apiKey: newApiKey,
      });
      setNewApiKey(``);
      setConnections((prev) => [created, ...prev]);
      setSelectedId(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setCreating(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!selectedId) {
      return;
    }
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
      const result = await saveProfile(authHeaders, selectedId, parsed);
      setProfileHash(result.profileContentHash);
      await loadConnections();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRotate = async () => {
    if (!selectedId || !rotateKey.trim()) {
      return;
    }
    setError(null);
    try {
      await rotateConnectionKey(authHeaders, selectedId, rotateKey);
      setRotateKey(``);
      await loadConnections();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSoftDelete = async () => {
    if (!selectedId) {
      return;
    }
    if (!window.confirm(`Soft-delete this connection? Runs will fail closed.`)) {
      return;
    }
    try {
      await softDeleteConnection(authHeaders, selectedId);
      setSelectedId(null);
      await loadConnections();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <Box>
      <PageHeader
        title="Integrations (Admin)"
        subtitle="Phase 1 connections: validate-on-save keys, CMS scoping, profiles with profileContentHash"
      />

      {!hasAuth && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Sign in to manage tenant integration connections.
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      <Stack direction={{ xs: `column`, md: `row` }} spacing={2}>
        <Paper sx={{ p: 2, flex: 1, minWidth: 280 }}>
          <Typography variant="subtitle1" gutterBottom>
            Connections
          </Typography>
          <List dense>
            {connections.map((row) => (
              <ListItem key={row.id} disablePadding>
                <ListItemButton
                  selected={row.id === selectedId}
                  onClick={() => setSelectedId(row.id)}
                >
                  <ListItemText
                    primary={row.displayName ?? row.vendor}
                    secondary={`${row.vendor} · …${row.keyFingerprintSuffix ?? `????`}`}
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
          {loading && (
            <Typography variant="body2" color="text.secondary">
              Loading…
            </Typography>
          )}
        </Paper>

        <Stack spacing={2} sx={{ flex: 2 }}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Add connection
            </Typography>
            <Stack spacing={2}>
              <TextField
                select
                label="Vendor"
                value={newVendor}
                onChange={(e) => setNewVendor(e.target.value)}
                size="small"
              >
                {PHASE1_ADMIN_VENDORS.map((v) => (
                  <MenuItem key={v.id} value={v.id}>
                    {v.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Display name"
                value={newDisplayName}
                onChange={(e) => setNewDisplayName(e.target.value)}
                size="small"
              />
              <TextField
                label={newSecretField.label}
                placeholder={newSecretField.placeholder}
                helperText={newSecretField.helperText}
                type={newVendor === `smtp` ? `text` : `password`}
                value={newApiKey}
                onChange={(e) => setNewApiKey(e.target.value)}
                size="small"
                multiline={newVendor === `smtp`}
                minRows={newVendor === `smtp` ? 4 : undefined}
                autoComplete="new-password"
                sx={
                  newVendor === `smtp`
                    ? { '& textarea': { fontFamily: `monospace`, fontSize: `0.85rem` } }
                    : undefined
                }
              />
              {scopingBundles.map((bundle) => (
                <ScopingPanel key={bundle.key} bundle={bundle} />
              ))}
              <Button
                variant="contained"
                onClick={handleCreate}
                disabled={!hasAuth || creating}
              >
                Validate &amp; save key
              </Button>
            </Stack>
          </Paper>

          {selected && (
            <Paper sx={{ p: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle1">
                  {selected.displayName ?? selected.vendor}
                </Typography>
                {profileHash && (
                  <Chip size="small" label={`hash ${profileHash.slice(0, 18)}…`} />
                )}
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Replace key (masked suffix updates after save)
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <TextField
                  type={selected?.vendor === `smtp` ? `text` : `password`}
                  size="small"
                  fullWidth
                  value={rotateKey}
                  onChange={(e) => setRotateKey(e.target.value)}
                  label={rotateSecretField.rotateLabel}
                  placeholder={rotateSecretField.placeholder}
                  helperText={rotateSecretField.helperText}
                  multiline={selected?.vendor === `smtp`}
                  minRows={selected?.vendor === `smtp` ? 4 : undefined}
                  autoComplete="new-password"
                  sx={
                    selected?.vendor === `smtp`
                      ? { '& textarea': { fontFamily: `monospace`, fontSize: `0.85rem` } }
                      : undefined
                  }
                />
                <Button variant="outlined" onClick={handleRotate} disabled={!hasAuth}>
                  Replace key
                </Button>
              </Stack>
              <Typography variant="body2" gutterBottom>
                Profile (JSON — validated on save; opIds: {PHASE1_OPERATION_IDS.join(`, `)})
              </Typography>
              <TextField
                multiline
                minRows={12}
                fullWidth
                value={profileJson}
                onChange={(e) => setProfileJson(e.target.value)}
                sx={{ fontFamily: `monospace`, mb: 2 }}
              />
              <Stack direction="row" spacing={1}>
                <Button
                  variant="contained"
                  onClick={handleSaveProfile}
                  disabled={!hasAuth || savingProfile}
                >
                  Save profile
                </Button>
                <Button color="error" variant="outlined" onClick={handleSoftDelete}>
                  Soft delete
                </Button>
              </Stack>
            </Paper>
          )}
        </Stack>
      </Stack>
    </Box>
  );
}

function ScopingPanel({ bundle }: { bundle: IntegrationScopingBundle }) {
  return (
    <Box sx={{ bgcolor: `action.hover`, p: 2, borderRadius: 1 }}>
      <Typography variant="subtitle2">{bundle.title}</Typography>
      <Typography variant="caption" color="text.secondary">
        {bundle.key}
      </Typography>
      <Typography variant="body2" sx={{ mt: 1 }}>
        Required for: {bundle.requiredForOps.join(`, `)}
      </Typography>
      <List dense component="ol" sx={{ pl: 2 }}>
        {bundle.steps.map((step) => (
          <ListItem key={step} component="li" sx={{ display: `list-item`, py: 0 }}>
            <Typography variant="body2">{step}</Typography>
          </ListItem>
        ))}
      </List>
      <Typography variant="body2" color="warning.main">
        Avoid: {bundle.antiPatterns.join(` · `)}
      </Typography>
    </Box>
  );
}
