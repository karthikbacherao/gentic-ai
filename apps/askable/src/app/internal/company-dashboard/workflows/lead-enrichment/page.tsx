"use client";

import * as React from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Stack,
  Paper,
  Chip,
  Collapse,
} from '@mui/material';

export default function LeadEnrichmentPage() {
  const [freeForm, setFreeForm] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<any | null>(null);
  const [expandedContactId, setExpandedContactId] = React.useState<string | null>(
    null
  );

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
        contact data and store it in the internal database.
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
        <Box sx={{ mt: 3, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Enriched business summary */}
          {result.business && (
            <Box>
              <Typography variant="subtitle1" gutterBottom>
                Enriched business
              </Typography>
              <Typography variant="body1">
                {result.business.name || 'Unknown business'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {result.business.website || 'No website'} ·{' '}
                {result.business.industry || '—'} ·{' '}
                {result.business.country || '—'}
              </Typography>
              {result.business.notes && (
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 1 }}
                >
                  {result.business.notes}
                </Typography>
              )}
            </Box>
          )}

          {/* Enriched contacts – collapsible, similar to business enrichment UI */}
          <Box>
            <Typography variant="subtitle1" gutterBottom>
              Enriched contacts
            </Typography>
            {!Array.isArray(result.contacts) || result.contacts.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No contacts were inferred from this input.
              </Typography>
            ) : (
              <Stack spacing={2}>
                {result.contacts.map((c: any, index: number) => {
                  const raw = c.rawData || {};
                  const summary =
                    raw.summary || raw.notes || c.relevanceReason || '';
                  const askableQuestions = Array.isArray(raw.askableQuestions)
                    ? raw.askableQuestions
                    : [];
                  const signals = Array.isArray(raw.signals)
                    ? raw.signals
                    : [];
                  const contactId = c.id || String(index);
                  const isExpanded = expandedContactId === contactId;

                  return (
                    <Paper
                      key={contactId}
                      variant="outlined"
                      sx={{ overflow: 'hidden' }}
                    >
                      <Box
                        component="button"
                        onClick={() =>
                          setExpandedContactId(
                            isExpanded ? null : (contactId as string)
                          )
                        }
                        sx={{
                          width: '100%',
                          p: 1.5,
                          textAlign: 'left',
                          border: 'none',
                          background: 'none',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <Box sx={{ mr: 2 }}>
                          <Typography variant="subtitle1">
                            {c.fullName || 'Unknown contact'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {c.roleTitle || 'Unknown title'} ·{' '}
                            {c.department || 'Unknown dept'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {c.email || 'No email'}
                            {c.linkedinUrl ? ` · ${c.linkedinUrl}` : ''}
                          </Typography>
                        </Box>
                        <Chip
                          size="small"
                          label={isExpanded ? 'Collapse' : 'Expand'}
                        />
                      </Box>
                      <Collapse in={isExpanded}>
                        <Box sx={{ px: 1.5, pb: 1.5 }}>
                          {summary && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Summary & rationale
                              </Typography>
                              <Typography variant="body2">{summary}</Typography>
                            </Box>
                          )}
                          {askableQuestions.length > 0 && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Askable-specific questions
                              </Typography>
                              <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                                {askableQuestions.map((q: any, i: number) => (
                                  <Box key={i}>
                                    <Typography
                                      variant="body2"
                                      fontWeight={500}
                                    >
                                      {q.question}
                                    </Typography>
                                    <Typography
                                      variant="body2"
                                      color="text.secondary"
                                    >
                                      {q.answer}
                                    </Typography>
                                  </Box>
                                ))}
                              </Stack>
                            </Box>
                          )}
                          {signals.length > 0 && (
                            <Box>
                              <Typography variant="caption" color="text.secondary">
                                Signals about this contact
                              </Typography>
                              <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                                {signals.map((s: any, i: number) => (
                                  <Typography key={i} variant="body2">
                                    <strong>{s.signal}</strong> — {s.finding}
                                  </Typography>
                                ))}
                              </Stack>
                            </Box>
                          )}
                        </Box>
                      </Collapse>
                    </Paper>
                  );
                })}
              </Stack>
            )}
          </Box>
        </Box>
      )}
    </Box>
  );
}

