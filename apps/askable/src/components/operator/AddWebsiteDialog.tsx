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
import { markWebsiteOnboarding } from '@/lib/admin/onboarding-state';

type AddWebsiteDialogProps = {
  open: boolean;
  onClose: () => void;
  onAdded?: (domain: string) => void;
};

function normalizeSiteUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function AddWebsiteDialog({ open, onClose, onAdded }: AddWebsiteDialogProps) {
  const { getAuthHeaders, switchTenant } = useAuth();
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
    const normalizedUrl = normalizeSiteUrl(siteUrl);
    if (!normalizedUrl) return;

    setSubmitting(true);
    setMessage(null);
    try {
      const headers = getAuthHeaders();
      const added = await adminFetch<{
        tenantId: string;
        domain: string;
        siteRootUrl: string;
        knowledgeCollectionId?: string;
      }>(
        '/api/askable/admin/tenants',
        headers,
        {
          method: 'POST',
          body: JSON.stringify({ action: 'add-website', siteRootUrl: normalizedUrl }),
        },
      );

      let crawlNote = '';
      try {
        await adminFetch('/api/askable/admin/knowledge/crawl', headers, {
          method: 'POST',
          body: JSON.stringify({
            siteRootUrl: added.siteRootUrl,
            crawlMode: 'SITEMAP',
            maxPages: 3,
            knowledgeCollectionId: added.knowledgeCollectionId,
            collectionKey: 'website',
            collectionName: 'Website Sources',
            skipWmRegistration: true,
            autoAdvance: false,
          }),
        });
        if (added.knowledgeCollectionId) {
          markWebsiteOnboarding({
            tenantId: added.tenantId,
            collectionId: added.knowledgeCollectionId,
            siteRootUrl: added.siteRootUrl,
            domain: added.domain,
          });
        }
        await switchTenant(added.tenantId);
        crawlNote = ' Knowledge crawl started.';
      } catch (crawlError) {
        crawlNote =
          crawlError instanceof Error
            ? ` Website added, but crawl could not start: ${crawlError.message}`
            : ' Website added, but crawl could not start.';
      }

      setMessage({
        type: crawlNote.includes('could not start') ? 'error' : 'success',
        text: `Added ${added.domain}.${crawlNote}`,
      });
      onAdded?.(added.domain);
      if (!crawlNote.includes('could not start')) {
        setTimeout(handleClose, 1200);
      }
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
            variant="outlined"
            autoComplete="url"
            InputLabelProps={{ shrink: true }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSubmit();
              }
            }}
          />
          {message && <Alert severity={message.type}>{message.text}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={handleClose} disabled={submitting}>Cancel</Button>
        <Button
          variant="contained"
          onClick={() => void handleSubmit()}
          disabled={!siteUrl.trim() || submitting}
          startIcon={submitting ? <CircularProgress size={18} color="inherit" /> : undefined}
        >
          {submitting ? 'Adding…' : 'Add website'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
