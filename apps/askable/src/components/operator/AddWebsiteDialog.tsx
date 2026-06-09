"use client";

import * as React from 'react';
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAuth } from '@/contexts/AuthContext';
import { adminFetch } from '@/lib/admin/admin-fetch';

type AddWebsiteDialogProps = {
  open: boolean;
  onClose: () => void;
  onAdded?: (domain: string) => void;
};

export function AddWebsiteDialog({ open, onClose, onAdded }: AddWebsiteDialogProps) {
  const { getAuthHeaders, updateUserTenant, refreshTenants } = useAuth();
  const [siteUrl, setSiteUrl] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [message, setMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleClose = () => {
    if (submitting) return;
    setSiteUrl('');
    setMessage(null);
    onClose();
  };

  const handleSubmit = async () => {
    if (!siteUrl.trim()) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const headers = getAuthHeaders();
      const added = await adminFetch<{ tenantId: string; domain: string; siteRootUrl: string }>(
        '/api/askable/admin/tenants',
        headers,
        {
          method: 'POST',
          body: JSON.stringify({ action: 'add-website', siteRootUrl: siteUrl.trim() }),
        },
      );

      await adminFetch('/api/askable/admin/knowledge/crawl', headers, {
        method: 'POST',
        body: JSON.stringify({
          siteRootUrl: added.siteRootUrl,
          crawlMode: 'BASIC',
          maxPages: 25,
        }),
      });

      updateUserTenant(added.tenantId);
      await refreshTenants();
      setMessage({ type: 'success', text: `Added ${added.domain} and started knowledge crawl.` });
      onAdded?.(added.domain);
      setTimeout(handleClose, 1200);
    } catch (e) {
      setMessage({
        type: 'error',
        text: e instanceof Error ? e.message : 'Failed to add website',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>Add website</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <Typography variant="body2" color="text.secondary">
            Your website domain becomes the workspace key for agents, knowledge, and integrations.
          </Typography>
          <TextField
            fullWidth
            label="Website URL"
            placeholder="https://example.com"
            value={siteUrl}
            onChange={(e) => setSiteUrl(e.target.value)}
            disabled={submitting}
          />
          {message && <Alert severity={message.type}>{message.text}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={submitting}>Cancel</Button>
        <Button
          variant="contained"
          onClick={handleSubmit}
          disabled={!siteUrl.trim() || submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {submitting ? 'Adding…' : 'Add website'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
