'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { genticAccountSettingsPage } from '@/cms/gentic-dashboard';
import { useAuth } from '@/contexts/AuthContext';

type AccountProfile = {
  id: string;
  email: string;
  name: string;
  tenantId: string;
  role: string;
};

export default function SettingsAccountClient() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [account, setAccount] = React.useState<AccountProfile | null>(null);
  const [name, setName] = React.useState('');

  React.useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    async function load() {
      try {
        const res = await fetch('/api/gentic/admin/account', {
          headers: getAuthHeaders(),
          cache: 'no-store',
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? 'Failed to load account');
        if (!cancelled) {
          setAccount(json.account);
          setName(json.account.name ?? '');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load account');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [authLoading, getAuthHeaders]);

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const res = await fetch('/api/gentic/admin/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ name: name.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to save account');
      setAccount(json.account);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save account');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 560 }}>
      <Typography variant="h4" gutterBottom>
        {genticAccountSettingsPage.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {genticAccountSettingsPage.subtitle}
      </Typography>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {saved ? <Alert severity="success" sx={{ mb: 2 }}>Account updated</Alert> : null}

      <Stack spacing={2}>
        <TextField label="Email" value={account?.email ?? ''} disabled />
        <TextField label="Display name" value={name} onChange={(e) => setName(e.target.value)} />
        <TextField label="Tenant" value={account?.tenantId ?? ''} disabled />
        <TextField label="Role" value={account?.role ?? ''} disabled />
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          disabled={saving || !name.trim()}
          onClick={() => void save()}
        >
          Save account
        </Button>
      </Stack>
    </Box>
  );
}
