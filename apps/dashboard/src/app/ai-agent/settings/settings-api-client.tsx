'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/Delete';
import { genticApiSettingsPage } from '@/cms/gentic-dashboard';
import { useAuth } from '@/contexts/AuthContext';

type ApiKeyRow = {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
};

export default function SettingsApiClient() {
  const { getAuthHeaders, loading: authLoading } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [keys, setKeys] = React.useState<ApiKeyRow[]>([]);
  const [name, setName] = React.useState('');
  const [createdSecret, setCreatedSecret] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/gentic/admin/api-keys', { headers, cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to load API keys');
      setKeys(json.keys ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load API keys');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (!authLoading) void load();
  }, [authLoading, load]);

  const createKey = async () => {
    if (!name.trim()) return;
    setBusy(true);
    setError(null);
    setCreatedSecret(null);
    try {
      const res = await fetch('/api/gentic/admin/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...getAuthHeaders() },
        body: JSON.stringify({ name: name.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to create API key');
      setCreatedSecret(json.key?.secret ?? null);
      setName('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create API key');
    } finally {
      setBusy(false);
    }
  };

  const deleteKey = async (keyId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/gentic/admin/api-keys/${encodeURIComponent(keyId)}`, {
        method: 'DELETE',
        headers: getAuthHeaders(),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? 'Failed to delete API key');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete API key');
    } finally {
      setBusy(false);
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
    <Box sx={{ maxWidth: 900 }}>
      <Typography variant="h4" gutterBottom>
        {genticApiSettingsPage.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {genticApiSettingsPage.subtitle}
      </Typography>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {createdSecret ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Copy this key now — it will not be shown again: <code>{createdSecret}</code>
        </Alert>
      ) : null}

      <Card variant="outlined" sx={{ mb: 3 }}>
        <CardContent>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Key name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              sx={{ flex: 1 }}
            />
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              disabled={busy || !name.trim()}
              onClick={() => void createKey()}
            >
              Create key
            </Button>
          </Stack>
        </CardContent>
      </Card>

      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Name</TableCell>
            <TableCell>Prefix</TableCell>
            <TableCell>Created</TableCell>
            <TableCell align="right">Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {keys.map((row) => (
            <TableRow key={row.id}>
              <TableCell>{row.name}</TableCell>
              <TableCell>{row.prefix}</TableCell>
              <TableCell>{new Date(row.createdAt).toLocaleString()}</TableCell>
              <TableCell align="right">
                <Button
                  size="small"
                  color="error"
                  startIcon={<DeleteIcon />}
                  disabled={busy}
                  onClick={() => void deleteKey(row.id)}
                >
                  Revoke
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  );
}
