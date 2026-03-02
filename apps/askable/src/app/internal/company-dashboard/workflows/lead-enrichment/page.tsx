"use client";

import * as React from 'react';
import { Box, Typography, TextField, Button } from '@mui/material';

export default function LeadEnrichmentPage() {
  const [freeForm, setFreeForm] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<any | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch(
        '/api/internal/company-dashboard/lead-enrichment',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ freeForm }),
        }
      );

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.error || data.details || 'Failed to run lead enrichment'
        );
      }

      const data = await res.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h4" gutterBottom>
        Lead Enrichment
      </Typography>
      <Typography variant="body1" color="text.secondary">
        Paste any details you have about a business or contact (email, website,
        notes, etc.). This will enrich the lead into structured business +
        contact data, store it in the internal database, and sync contacts to
        HubSpot.
      </Typography>

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1 }}
      >
        <TextField
          label="Lead details"
          multiline
          minRows={4}
          fullWidth
          value={freeForm}
          onChange={(e) => setFreeForm(e.target.value)}
        />

        <Button
          type="submit"
          variant="contained"
          disabled={loading || !freeForm.trim()}
        >
          {loading ? 'Enriching…' : 'Run lead enrichment'}
        </Button>
      </Box>

      {error && (
        <Typography variant="body2" color="error">
          {error}
        </Typography>
      )}

      {result && (
        <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Enriched business
            </Typography>
            <Box
              component="pre"
              sx={{
                p: 2,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                fontSize: 12,
                maxHeight: 260,
                overflow: 'auto',
                bgcolor: 'background.paper',
              }}
            >
              {JSON.stringify(result.business, null, 2)}
            </Box>
          </Box>

          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Enriched contacts
            </Typography>
            <Box
              component="pre"
              sx={{
                p: 2,
                borderRadius: 1,
                border: '1px solid',
                borderColor: 'divider',
                fontSize: 12,
                maxHeight: 260,
                overflow: 'auto',
                bgcolor: 'background.paper',
              }}
            >
              {JSON.stringify(result.contacts, null, 2)}
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
}

