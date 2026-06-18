'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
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
import { parseJsonResponse } from '@/lib/gentic/admin/fetch-json';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { useAuth } from '@/contexts/AuthContext';

type ApiKeyRow = {
  id: string;
  name: string;
  prefix: string;
  createdAt: string;
};

export default function SettingsApiClient() {
  const { getAuthHeaders, loading: authLoading, user } = useAuth();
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
      setError('Sign in to manage API keys.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/gentic/admin/api-keys', { headers, cache: 'no-store' });
      const json = await parseJsonResponse<{ keys?: ApiKeyRow[]; error?: string }>(res);
      if (!res.ok) throw new Error(json.error ?? 'Failed to load API keys');
      setKeys(json.keys ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load API keys');
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders]);

  React.useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      setError('Sign in to manage API keys.');
      return;
    }
    void load();
  }, [authLoading, user, load]);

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
      const json = await parseJsonResponse<{ key?: { secret?: string }; error?: string }>(res);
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
      const json = await parseJsonResponse<{ error?: string }>(res);
      if (!res.ok) throw new Error(json.error ?? 'Failed to delete API key');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete API key');
    } finally {
      setBusy(false);
    }
  };

  if (authLoading || loading) {
    return <AIAgentDashboardSkeleton />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1100px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticApiSettingsPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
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
          <Typography variant="h6" gutterBottom>
            Create API key
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Keys authenticate programmatic access to Gentic admin APIs. Store secrets securely.
          </Typography>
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

      <Card variant="outlined">
        <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
          <Box sx={{ px: 2, py: 2 }}>
            <Typography variant="h6">Active keys</Typography>
          </Box>
          <Table size="small" sx={{ tableLayout: 'fixed' }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: '30%', whiteSpace: 'nowrap' }}>Name</TableCell>
                <TableCell sx={{ width: '25%', whiteSpace: 'nowrap' }}>Prefix</TableCell>
                <TableCell sx={{ width: '25%', whiteSpace: 'nowrap' }}>Created</TableCell>
                <TableCell align="right" sx={{ width: '20%', whiteSpace: 'nowrap' }}>
                  Actions
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {keys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Typography variant="body2" color="text.secondary">
                      No API keys yet. Create one above to get started.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                keys.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {row.name}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>{row.prefix}</TableCell>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      {new Date(row.createdAt).toLocaleString()}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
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
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </Box>
  );
}
