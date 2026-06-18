// @ts-nocheck
'use client';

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
import type { IntegrationScopingBundle } from '@repo/integrations/admin';
import { connectionSecretFieldMeta } from '@/lib/gentic/integrations/vendor-meta';
import { PHASE1_OPERATION_IDS, useIntegrationsOps } from '@/lib/gentic/integrations/use-integrations-ops';

type IntegrationsAdminPanelProps = {
  ops: ReturnType<typeof useIntegrationsOps>;
  showConnectionList?: boolean;
  layout?: 'split' | 'formOnly';
  allowedVendors?: string[];
};

function ScopingPanel({ bundle }: { bundle: IntegrationScopingBundle }) {
  return (
    <Box sx={{ bgcolor: 'action.hover', p: 2, borderRadius: 1 }}>
      <Typography variant="subtitle2">{bundle.title}</Typography>
      <Typography variant="caption" color="text.secondary">
        {bundle.key}
      </Typography>
      <Typography variant="body2" sx={{ mt: 1 }}>
        Required for: {bundle.requiredForOps.join(', ')}
      </Typography>
      <List dense component="ol" sx={{ pl: 2 }}>
        {bundle.steps.map((step) => (
          <ListItem key={step} component="li" sx={{ display: 'list-item', py: 0 }}>
            <Typography variant="body2">{step}</Typography>
          </ListItem>
        ))}
      </List>
      <Typography variant="body2" color="warning.main">
        Avoid: {bundle.antiPatterns.join(' · ')}
      </Typography>
    </Box>
  );
}

export default function IntegrationsAdminPanel({
  ops,
  showConnectionList = true,
  layout = 'split',
  allowedVendors,
}: IntegrationsAdminPanelProps) {
  const newSecretField = connectionSecretFieldMeta(ops.newVendor);
  const rotateSecretField = connectionSecretFieldMeta(ops.selected?.vendor ?? 'hubspot');
  const formOnly = layout === 'formOnly';
  const vendorOptions = allowedVendors
    ? ops.vendors.filter((vendor) => allowedVendors.includes(vendor.id))
    : ops.vendors;
  const FormWrapper = formOnly ? Box : Paper;

  return (
    <Stack spacing={2}>
      {!ops.hasAuth && (
        <Alert severity="warning">Sign in to manage tenant integration connections.</Alert>
      )}

      {ops.error && (
        <Alert severity="error" onClose={() => ops.setError(null)}>
          {ops.error}
        </Alert>
      )}

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        {showConnectionList && (
          <Paper sx={{ p: 2, flex: 1, minWidth: 280 }}>
            <Typography variant="subtitle1" gutterBottom>
              Connections
            </Typography>
            <List dense>
              {ops.connections.map((row) => (
                <ListItem key={row.id} disablePadding>
                  <ListItemButton
                    selected={row.id === ops.selectedId}
                    onClick={() => ops.setSelectedId(row.id)}
                  >
                    <ListItemText
                      primary={row.displayName ?? row.vendor}
                      secondary={`${row.vendor} · …${row.keyFingerprintSuffix ?? '????'}`}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
            {ops.loading && (
              <Typography variant="body2" color="text.secondary">
                Loading…
              </Typography>
            )}
          </Paper>
        )}

        <Stack spacing={2} sx={{ flex: formOnly ? 1 : 2 }}>
          <FormWrapper sx={formOnly ? undefined : { p: 2 }}>
            <Typography variant="subtitle1" gutterBottom>
              Add connection
            </Typography>
            <Stack spacing={2}>
              <TextField
                select
                label="Vendor"
                value={ops.newVendor}
                onChange={(e) => ops.setNewVendor(e.target.value)}
                size="small"
              >
                {vendorOptions.map((v) => (
                  <MenuItem key={v.id} value={v.id}>
                    {v.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Display name"
                value={ops.newDisplayName}
                onChange={(e) => ops.setNewDisplayName(e.target.value)}
                size="small"
              />
              <TextField
                label={newSecretField.label}
                placeholder={newSecretField.placeholder}
                helperText={newSecretField.helperText}
                type={ops.newVendor === 'smtp' ? 'text' : 'password'}
                value={ops.newApiKey}
                onChange={(e) => ops.setNewApiKey(e.target.value)}
                size="small"
                multiline={ops.newVendor === 'smtp'}
                minRows={ops.newVendor === 'smtp' ? 4 : undefined}
                autoComplete="new-password"
              />
              {ops.scopingBundles.map((bundle) => (
                <ScopingPanel key={bundle.key} bundle={bundle} />
              ))}
              <Button
                variant="contained"
                onClick={() => void ops.handleCreate()}
                disabled={!ops.hasAuth || ops.creating}
              >
                Validate & save key
              </Button>
            </Stack>
          </FormWrapper>

          {ops.selected && (
            <FormWrapper sx={formOnly ? undefined : { p: 2 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                <Typography variant="subtitle1">
                  {ops.selected.displayName ?? ops.selected.vendor}
                </Typography>
                {ops.profileHash && (
                  <Chip size="small" label={`hash ${ops.profileHash.slice(0, 18)}…`} />
                )}
              </Stack>
              <Divider sx={{ my: 2 }} />
              <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
                <TextField
                  type={ops.selected.vendor === 'smtp' ? 'text' : 'password'}
                  size="small"
                  fullWidth
                  value={ops.rotateKey}
                  onChange={(e) => ops.setRotateKey(e.target.value)}
                  label={rotateSecretField.rotateLabel}
                  placeholder={rotateSecretField.placeholder}
                  autoComplete="new-password"
                />
                <Button variant="outlined" onClick={() => void ops.handleRotate()} disabled={!ops.hasAuth}>
                  Replace key
                </Button>
              </Stack>
              <Typography variant="body2" gutterBottom>
                Profile (JSON — opIds: {PHASE1_OPERATION_IDS.join(', ')})
              </Typography>
              <TextField
                multiline
                minRows={12}
                fullWidth
                value={ops.profileJson}
                onChange={(e) => ops.setProfileJson(e.target.value)}
                sx={{ fontFamily: 'monospace', mb: 2 }}
              />
              <Stack direction="row" spacing={1}>
                <Button
                  variant="contained"
                  onClick={() => void ops.handleSaveProfile()}
                  disabled={!ops.hasAuth || ops.savingProfile}
                >
                  Save profile
                </Button>
                <Button color="error" variant="outlined" onClick={() => void ops.handleSoftDelete()}>
                  Soft delete
                </Button>
              </Stack>
            </FormWrapper>
          )}
        </Stack>
      </Stack>
    </Stack>
  );
}
