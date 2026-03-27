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
  Alert,
  CircularProgress,
  Menu,
  MenuItem,
  Divider,
} from '@mui/material';
import ArrowDropDownIcon from '@mui/icons-material/ArrowDropDown';
import companyDashboardConfig from '@/cms/company-dashboard';

type CampaignChannel = 'email' | 'telephony' | 'linkedin';

const copy = companyDashboardConfig.copy.addLeadsToCampaign;

export default function AddLeadsToCampaignWorkflowPage() {
  const wf = companyDashboardConfig.workflows.find(
    (w: { slug: string }) => w.slug === 'add-leads-to-campaign'
  );

  const [freeForm, setFreeForm] = React.useState('');
  const [enriching, setEnriching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<any | null>(null);
  const [expandedContactId, setExpandedContactId] = React.useState<string | null>(
    null
  );

  const [menuAnchor, setMenuAnchor] = React.useState<null | HTMLElement>(null);
  const [menuContactId, setMenuContactId] = React.useState<string | null>(null);
  const [addingKey, setAddingKey] = React.useState<string | null>(null);
  const [addFeedback, setAddFeedback] = React.useState<{
    contactId: string;
    message: string;
    severity: 'success' | 'error';
  } | null>(null);

  const closeMenu = () => {
    setMenuAnchor(null);
    setMenuContactId(null);
  };

  async function handleEnrich(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setAddFeedback(null);
    setEnriching(true);

    try {
      const res = await fetch('/api/internal/company-dashboard/lead-enrichment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ freeForm }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(
          data.error || data.details || 'Failed to run lead enrichment'
        );
      }

      const data = await res.json();
      setResult(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setEnriching(false);
    }
  }

  async function handleAddToCampaign(channel: CampaignChannel, personLeadId: string) {
    setAddFeedback(null);
    const key = `${personLeadId}:${channel}`;
    setAddingKey(key);
    closeMenu();

    try {
      const res = await fetch('/api/internal/company-dashboard/add-to-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ channel, personLeadId }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(
          data.error || data.details || 'Failed to add lead to campaign'
        );
      }

      setAddFeedback({
        contactId: personLeadId,
        message: `Added to ${channel} campaign (Lemlist lead id: ${data.lemlistLeadId || '—'}).`,
        severity: 'success',
      });
    } catch (err: unknown) {
      setAddFeedback({
        contactId: personLeadId,
        message: err instanceof Error ? err.message : 'Add failed',
        severity: 'error',
      });
    } finally {
      setAddingKey(null);
    }
  }

  const openMenu = (e: React.MouseEvent<HTMLElement>, contactId: string) => {
    setMenuAnchor(e.currentTarget);
    setMenuContactId(contactId);
  };

  return (
    <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Typography variant="h4">{wf?.title ?? 'Add leads to campaign'}</Typography>
        {wf?.category && <Chip label={wf.category} size="small" />}
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 720 }}>
        {wf?.description}
      </Typography>

      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {addFeedback && (
        <Alert
          severity={addFeedback.severity}
          onClose={() => setAddFeedback(null)}
        >
          {addFeedback.message}
        </Alert>
      )}

      <Box
        component="form"
        onSubmit={handleEnrich}
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        <TextField
          label={copy.leadDetailsLabel}
          helperText={copy.leadDetailsHelper}
          multiline
          minRows={4}
          fullWidth
          value={freeForm}
          onChange={(e) => setFreeForm(e.target.value)}
        />

        <Stack direction="row" alignItems="center" spacing={2}>
          <Button
            type="submit"
            variant="contained"
            disabled={enriching || !freeForm.trim()}
          >
            {copy.enrichButton}
          </Button>
          {enriching && (
            <Stack direction="row" alignItems="center" spacing={1}>
              <CircularProgress size={22} />
              <Typography variant="body2" color="text.secondary">
                {copy.enrichingStatus}
              </Typography>
            </Stack>
          )}
        </Stack>
      </Box>

      {result && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Divider />

          <Typography variant="h6">{copy.enrichedSectionTitle}</Typography>

          {result.business && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                Company
              </Typography>
              <Typography variant="body1">
                {result.business.name || 'Unknown business'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {result.business.website || 'No website'} ·{' '}
                {result.business.industry || '—'} · {result.business.country || '—'}
              </Typography>
              {result.business.notes && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  {result.business.notes}
                </Typography>
              )}
            </Paper>
          )}

          {!Array.isArray(result.contacts) || result.contacts.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No contacts were inferred from this input. Try adding an email or full name.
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
                const signals = Array.isArray(raw.signals) ? raw.signals : [];
                const contactId = (c.id as string) || String(index);
                const isExpanded = expandedContactId === contactId;
                const hasEmail = Boolean(c.email && String(c.email).trim());
                const addingForThis =
                  addingKey?.startsWith(`${contactId}:`) ?? false;

                return (
                  <Paper key={contactId} variant="outlined" sx={{ overflow: 'hidden' }}>
                    <Box
                      sx={{
                        p: 1.5,
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 2,
                        flexWrap: 'wrap',
                      }}
                    >
                      <Box
                        component="button"
                        type="button"
                        onClick={() =>
                          setExpandedContactId(isExpanded ? null : contactId)
                        }
                        sx={{
                          flex: 1,
                          minWidth: 200,
                          textAlign: 'left',
                          border: 'none',
                          background: 'none',
                          cursor: 'pointer',
                          p: 0,
                        }}
                      >
                        <Typography variant="subtitle1">
                          {c.fullName || 'Unknown contact'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {c.roleTitle || '—'} · {c.department || '—'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {c.email || 'No email'}
                          {c.phoneNumber ? ` · ${c.phoneNumber}` : ''}
                        </Typography>
                        {result.business?.name && (
                          <Typography variant="body2" color="text.secondary">
                            Company: {result.business.name}
                          </Typography>
                        )}
                        {c.linkedinUrl && (
                          <Typography variant="body2" color="text.secondary">
                            LinkedIn: {c.linkedinUrl}
                          </Typography>
                        )}
                      </Box>

                      <Stack direction="row" alignItems="center" spacing={1}>
                        {addingForThis && (
                          <CircularProgress size={20} aria-label={copy.addingStatus} />
                        )}
                        <Button
                          variant="contained"
                          size="small"
                          endIcon={<ArrowDropDownIcon />}
                          disabled={!hasEmail || Boolean(addingKey)}
                          onClick={(e) => openMenu(e, contactId)}
                          aria-haspopup="true"
                        >
                          {copy.addToLabel}
                        </Button>
                        <Chip
                          size="small"
                          label={isExpanded ? 'Less details' : 'More details'}
                          onClick={() =>
                            setExpandedContactId(isExpanded ? null : contactId)
                          }
                          sx={{ cursor: 'pointer' }}
                        />
                      </Stack>
                    </Box>

                    {!hasEmail && (
                      <Box sx={{ px: 1.5, pb: 1.5 }}>
                        <Typography variant="caption" color="warning.main">
                          Add to campaign requires an email address. Enrich again or
                          paste an email in the lead details.
                        </Typography>
                      </Box>
                    )}

                    <Menu
                      anchorEl={menuAnchor}
                      open={Boolean(menuAnchor) && menuContactId === contactId}
                      onClose={closeMenu}
                      anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                    >
                      <MenuItem
                        onClick={() =>
                          handleAddToCampaign('email', c.id as string)
                        }
                      >
                        {copy.addToEmail}
                      </MenuItem>
                      <MenuItem
                        onClick={() =>
                          handleAddToCampaign('telephony', c.id as string)
                        }
                      >
                        {copy.addToTelephony}
                      </MenuItem>
                      <MenuItem
                        onClick={() =>
                          handleAddToCampaign('linkedin', c.id as string)
                        }
                      >
                        {copy.addToLinkedIn}
                      </MenuItem>
                    </Menu>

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
                                  <Typography variant="body2" fontWeight={500}>
                                    {q.question}
                                  </Typography>
                                  <Typography variant="body2" color="text.secondary">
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
                              Signals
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

          <Typography variant="caption" color="text.secondary" display="block">
            {copy.campaignConfiguredHint}
          </Typography>
        </Box>
      )}
    </Box>
  );
}
