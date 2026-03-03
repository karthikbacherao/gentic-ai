"use client";

import * as React from 'react';
import {
  Box,
  Typography,
  Stack,
  TextField,
  Button,
  Chip,
  Alert,
  AlertTitle,
  Checkbox,
  FormControlLabel,
  Collapse,
  Divider,
  Paper,
} from '@mui/material';
import companyDashboardConfig from '@/cms/company-dashboard';

type WorkflowSlug = 'leads-generation' | 'email-lead' | string;

type BusinessRow = {
  id: number;
  name: string;
  website?: string;
  industry?: string;
  country?: string;
  revenueRange?: string;
  _raw: any;
};

type PersonRow = {
  id: string;
  businessName?: string;
  fullName?: string;
  roleTitle?: string;
  department?: string;
  email?: string;
  linkedinUrl?: string;
  relevanceReason?: string;
};

type BusinessLeadRow = {
  id: string;
  name: string;
  website?: string | null;
  industry?: string | null;
  subIndustry?: string | null;
  country?: string | null;
  status?: string | null;
  createdAt?: string;
};

const ENRICHMENT_PAGE_SIZE = 8;

function useWorkflowConfig(slug: WorkflowSlug) {
  return companyDashboardConfig.workflows.find((wf: any) => wf.slug === slug);
}

async function postJson(path: string, body: any) {
  const res = await fetch(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || data.details || 'Request failed');
  }
  return res.json();
}

export default function CompanyWorkflowRunnerPage({
  params,
}: {
  params: Promise<{ workflow: string }>;
}) {
  const { workflow } = React.use(params);
  const slug = workflow as WorkflowSlug;
  const config = useWorkflowConfig(slug);

  const [criteria, setCriteria] = React.useState(
    config?.defaultCriteriaExamples?.[0] || ''
  );
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [businessRows, setBusinessRows] = React.useState<BusinessRow[]>([]);
  const [selectedBusinessRowIds, setSelectedBusinessRowIds] = React.useState<
    (string | number)[]
  >([]);

  const [peopleRows, setPeopleRows] = React.useState<PersonRow[]>([]);
  const [selectedPeopleIds, setSelectedPeopleIds] = React.useState<string[]>([]);

  const [statusMessage, setStatusMessage] = React.useState<string | null>(null);

  // Business enrichment: list of businesses from DB, selection, and run state
  const [enrichmentBusinesses, setEnrichmentBusinesses] = React.useState<
    BusinessLeadRow[]
  >([]);
  const [selectedEnrichmentIds, setSelectedEnrichmentIds] = React.useState<
    string[]
  >([]);
  const [enrichmentLoading, setEnrichmentLoading] = React.useState(false);
  const [lastEnrichmentResult, setLastEnrichmentResult] = React.useState<
    { businessId: string; businessName: string; enrichmentData: any }[]
  >([]);
  const [expandedEnrichmentId, setExpandedEnrichmentId] = React.useState<
    string | null
  >(null);
  const [enrichmentPage, setEnrichmentPage] = React.useState(0);

  React.useEffect(() => {
    if (slug !== 'business-enrichment') return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          '/api/internal/company-dashboard/business-leads?limit=200'
        );
        if (!res.ok || cancelled) return;
        const data = await res.json();
        if (cancelled) return;
        setEnrichmentBusinesses(data.businesses || []);
      } catch {
        if (!cancelled) setEnrichmentBusinesses([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!config) {
    return (
      <Box sx={{ py: 2 }}>
        <Typography variant="h5">Workflow not found</Typography>
      </Box>
    );
  }

  const isLeadsGeneration = slug === 'leads-generation';

  const handleRunLeadsGeneration = async () => {
    setError(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const data = await postJson(
        '/api/internal/company-dashboard/leads-generation',
        {
          action: 'generate-businesses',
          criteria,
        }
      );
      const businesses = data.businesses || [];
      const rows: BusinessRow[] = businesses.map(
        (b: any, index: number): BusinessRow => ({
          id: index + 1,
          name: b.name,
          website: b.website,
          industry: b.industry,
          country: b.country,
          revenueRange:
            b.revenueMin && b.revenueMax
              ? `${b.revenueMin.toLocaleString()} - ${b.revenueMax.toLocaleString()}`
              : '',
          _raw: b,
        })
      );
      setBusinessRows(rows);
      setSelectedBusinessRowIds(rows.map((r) => r.id));
      setStatusMessage(
        `Generated ${businesses.length} suggested businesses. Review and save the ones you want to keep.`
      );
    } catch (e: any) {
      setError(e.message || 'Failed to run leads generation');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSelectedBusinessesAndGeneratePeople = async () => {
    setError(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const selectedBusinesses = businessRows
        .filter((row) => selectedBusinessRowIds.includes(row.id))
        .map((row) => row._raw);

      const saveResult = await postJson(
        '/api/internal/company-dashboard/leads-generation',
        {
          action: 'save-business-leads',
          criteria,
          businesses: selectedBusinesses,
        }
      );

      const created = saveResult.created || [];
      const businessLeadIds = created.map((b: any) => b.id);

      const peopleResult = await postJson(
        '/api/internal/company-dashboard/leads-generation',
        {
          action: 'generate-people',
          businessLeadIds,
        }
      );

      const people = peopleResult.people || [];
      const peopleRowsMapped: PersonRow[] = people.map((p: any) => ({
        id: p.id,
        businessName: p.businessLead?.name,
        fullName: p.fullName,
        roleTitle: p.roleTitle,
        department: p.department,
        email: p.email,
        linkedinUrl: p.linkedinUrl,
        relevanceReason: p.relevanceReason,
      }));
      setPeopleRows(peopleRowsMapped);
      setSelectedPeopleIds(peopleRowsMapped.map((p) => p.id as string));

      setStatusMessage(
        `Saved ${created.length} businesses and generated ${people.length} people leads.`
      );
    } catch (e: any) {
      setError(e.message || 'Failed to save leads or generate contacts');
    } finally {
      setLoading(false);
    }
  };

  const handleEmailSelectedLeads = async () => {
    setError(null);
    setStatusMessage(null);
    setLoading(true);
    try {
      const result = await postJson(
        '/api/internal/company-dashboard/email-leads',
        {
          personLeadIds: selectedPeopleIds,
        }
      );
      setStatusMessage(
        `Email workflow started. Processed ${result.processedLeadIds?.length || 0} leads.`
      );
    } catch (e: any) {
      setError(e.message || 'Failed to start email workflow');
    } finally {
      setLoading(false);
    }
  };

  const isBusinessEnrichment = slug === 'business-enrichment';

  const handleRunBusinessEnrichment = async () => {
    if (selectedEnrichmentIds.length === 0) return;
    setError(null);
    setStatusMessage(null);
    setEnrichmentLoading(true);
    setLastEnrichmentResult([]);
    try {
      const result = await postJson(
        '/api/internal/company-dashboard/business-enrichment',
        { businessLeadIds: selectedEnrichmentIds }
      );
      const enriched = result.enriched || [];
      setLastEnrichmentResult(enriched);
      setStatusMessage(
        `Enrichment completed for ${enriched.length} business(es). See details below.`
      );
      if (enriched.length > 0) {
        setExpandedEnrichmentId(enriched[0].businessId);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to run business enrichment');
    } finally {
      setEnrichmentLoading(false);
    }
  };

  if (isBusinessEnrichment) {
    const totalEnrichmentPages = Math.max(
      1,
      Math.ceil(enrichmentBusinesses.length / ENRICHMENT_PAGE_SIZE)
    );
    const currentPage = Math.min(enrichmentPage, totalEnrichmentPages - 1);
    const pageStart = currentPage * ENRICHMENT_PAGE_SIZE;
    const pageEnd = pageStart + ENRICHMENT_PAGE_SIZE;
    const visibleBusinesses = enrichmentBusinesses.slice(pageStart, pageEnd);

    return (
      <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Typography variant="h4">{config.title}</Typography>
          <Chip label={config.category} size="small" />
        </Stack>
        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 720 }}>
          {config.description}
        </Typography>
        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            <AlertTitle>Error</AlertTitle>
            {error}
          </Alert>
        )}
        {statusMessage && (
          <Alert severity="success" onClose={() => setStatusMessage(null)}>
            {statusMessage}
          </Alert>
        )}
        <Box>
          <Typography variant="h6" gutterBottom>
            Select businesses to enrich
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            Choose one or more businesses from the internal database. The AI will answer
            configured questions and signals for each (relevance, use cases, pain points, recent news, etc.).
          </Typography>
          {enrichmentBusinesses.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              No business leads found. Run Leads Generation first to add businesses.
            </Typography>
          ) : (
            <>
              <Stack spacing={1} sx={{ mt: 1 }}>
                {visibleBusinesses.map((row) => {
                  const checked = selectedEnrichmentIds.includes(row.id);
                  return (
                    <Paper
                      key={row.id}
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 1.5,
                      }}
                    >
                      <Checkbox
                        size="small"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...selectedEnrichmentIds, row.id]
                            : selectedEnrichmentIds.filter((x) => x !== row.id);
                          setSelectedEnrichmentIds(next);
                        }}
                      />
                      <Box sx={{ flex: 1 }}>
                        <Typography variant="subtitle2">{row.name}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {row.website || 'No website'} · {row.industry || '—'} ·{' '}
                          {row.country || '—'}
                          {row.status ? ` · ${row.status}` : ''}
                        </Typography>
                      </Box>
                    </Paper>
                  );
                })}
              </Stack>
              <Box
                sx={{
                  mt: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  rowGap: 1,
                }}
              >
                <Typography variant="body2" color="text.secondary">
                  Showing {enrichmentBusinesses.length === 0 ? 0 : pageStart + 1}–
                  {Math.min(pageEnd, enrichmentBusinesses.length)} of{' '}
                  {enrichmentBusinesses.length}
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={currentPage === 0}
                    onClick={() =>
                      setEnrichmentPage((prev) => Math.max(0, prev - 1))
                    }
                  >
                    Previous
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    disabled={currentPage >= totalEnrichmentPages - 1}
                    onClick={() =>
                      setEnrichmentPage((prev) =>
                        Math.min(totalEnrichmentPages - 1, prev + 1)
                      )
                    }
                  >
                    Next
                  </Button>
                </Stack>
              </Box>
              <FormControlLabel
                sx={{ mt: 1 }}
                control={
                  <Checkbox
                    checked={
                      selectedEnrichmentIds.length > 0 &&
                      selectedEnrichmentIds.length === enrichmentBusinesses.length
                    }
                    indeterminate={
                      selectedEnrichmentIds.length > 0 &&
                      selectedEnrichmentIds.length < enrichmentBusinesses.length
                    }
                    onChange={(e) =>
                      setSelectedEnrichmentIds(
                        e.target.checked
                          ? enrichmentBusinesses.map((r) => r.id)
                          : []
                      )
                    }
                  />
                }
                label="Select all businesses"
              />
              <Box sx={{ mt: 2 }}>
                <Button
                  variant="contained"
                  onClick={handleRunBusinessEnrichment}
                  disabled={enrichmentLoading || selectedEnrichmentIds.length === 0}
                >
                  {enrichmentLoading
                    ? 'Running enrichment…'
                    : 'Run business enrichment'}
                </Button>
              </Box>
            </>
          )}

          {lastEnrichmentResult.length > 0 && (
            <Box sx={{ mt: 3 }}>
              <Typography variant="h6" gutterBottom>
                Enrichment results
              </Typography>
              <Stack spacing={2}>
                {lastEnrichmentResult.map((item) => {
                  const data = item.enrichmentData || {};
                  const basic = data.basicDetails || {};
                  const contact = data.contactInfo || {};
                  const questions = Array.isArray(data.questions)
                    ? data.questions
                    : [];
                  const signals = Array.isArray(data.signals)
                    ? data.signals
                    : [];
                  const isExpanded = expandedEnrichmentId === item.businessId;
                  return (
                    <Paper
                      key={item.businessId}
                      variant="outlined"
                      sx={{ overflow: 'hidden' }}
                    >
                      <Box
                        component="button"
                        onClick={() =>
                          setExpandedEnrichmentId(isExpanded ? null : item.businessId)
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
                        <Typography variant="subtitle1">
                          {item.businessName}
                        </Typography>
                        <Chip
                          size="small"
                          label={isExpanded ? 'Collapse' : 'Expand'}
                        />
                      </Box>
                      <Collapse in={isExpanded}>
                        <Box sx={{ px: 1.5, pb: 1.5 }}>
                          {basic.summary && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Summary
                              </Typography>
                              <Typography variant="body2">
                                {basic.summary}
                              </Typography>
                            </Box>
                          )}
                          {(contact.companyEmail || contact.companyPhone) && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Contact
                              </Typography>
                              <Typography variant="body2">
                                {contact.companyEmail && (
                                  <>Email: {contact.companyEmail}</>
                                )}
                                {contact.companyEmail && contact.companyPhone && ' · '}
                                {contact.companyPhone && (
                                  <>Phone: {contact.companyPhone}</>
                                )}
                              </Typography>
                            </Box>
                          )}
                          {(basic.size || basic.category) && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="body2" color="text.secondary">
                                {[basic.size, basic.category, basic.industry]
                                  .filter(Boolean)
                                  .join(' · ')}
                              </Typography>
                            </Box>
                          )}
                          {data.primaryUseCase && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Primary use case
                              </Typography>
                              <Typography variant="body2">
                                {data.primaryUseCase}
                              </Typography>
                            </Box>
                          )}
                          {data.secondaryUseCase && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Secondary use case
                              </Typography>
                              <Typography variant="body2">
                                {data.secondaryUseCase}
                              </Typography>
                            </Box>
                          )}
                          {questions.length > 0 && (
                            <Box sx={{ mb: 1.5 }}>
                              <Typography variant="caption" color="text.secondary">
                                Q&A
                              </Typography>
                              <Stack spacing={0.5} sx={{ mt: 0.5 }}>
                                {questions.map((q: any, i: number) => (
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
            </Box>
          )}
        </Box>
      </Box>
    );
  }

  if (slug === 'email-lead') {
    return (
      <Box sx={{ py: 2 }}>
        <Typography variant="h5" gutterBottom>
          {config.title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          This workflow is triggered from the Leads Generation UI. Use the Leads
          Generation workflow to select people leads and start the email workflow.
        </Typography>
        <Box sx={{ mt: 2 }}>
          <Button
            href="/internal/company-dashboard/workflows/leads-generation"
            variant="contained"
          >
            Go to Leads Generation
          </Button>
        </Box>
      </Box>
    );
  }

  if (!isLeadsGeneration) {
    return (
      <Box sx={{ py: 2 }}>
        <Typography variant="h5" gutterBottom>
          {config.title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          This workflow is currently orchestrated via the Leads Generation UI.
        </Typography>
        <Box sx={{ mt: 2 }}>
          <Button
            href="/internal/company-dashboard/workflows/leads-generation"
            variant="contained"
          >
            Go to Leads Generation
          </Button>
        </Box>
      </Box>
    );
  }

  const leadsCopy = companyDashboardConfig.copy.leadsGeneration;
  const peopleCopy = companyDashboardConfig.copy.peopleGeneration;
  const emailCopy = companyDashboardConfig.copy.emailWorkflow;

  return (
    <Box sx={{ py: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
      <Stack direction="row" alignItems="center" spacing={2}>
        <Typography variant="h4">{config.title}</Typography>
        <Chip label={config.category} size="small" />
      </Stack>
      <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 720 }}>
        {config.description}
      </Typography>

      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          <AlertTitle>Error</AlertTitle>
          {error}
        </Alert>
      )}
      {statusMessage && (
        <Alert severity="success" onClose={() => setStatusMessage(null)}>
          {statusMessage}
        </Alert>
      )}

      {/* Step 1: Criteria and business generation */}
      <Box>
        <Typography variant="h6" gutterBottom>
          1. Define targeting criteria
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
          {leadsCopy.criteriaHelper}
        </Typography>
        <TextField
          label={leadsCopy.criteriaLabel}
          multiline
          minRows={3}
          fullWidth
          value={criteria}
          onChange={(e) => setCriteria(e.target.value)}
        />
        {Array.isArray(config.defaultCriteriaExamples) && (
          <Stack direction="row" flexWrap="wrap" spacing={1} sx={{ mt: 1 }}>
            {config.defaultCriteriaExamples.map((ex: string, idx: number) => (
              <Chip
                key={idx}
                size="small"
                label={ex}
                onClick={() => setCriteria(ex)}
                sx={{ mb: 0.5 }}
              />
            ))}
          </Stack>
        )}
        <Box sx={{ mt: 2 }}>
          <Button
            variant="contained"
            onClick={handleRunLeadsGeneration}
            disabled={loading || !criteria.trim()}
          >
            Run leads generation
          </Button>
        </Box>
      </Box>

      {/* Step 2: Business table and save */}
      {businessRows.length > 0 && (
        <Box>
          <Typography variant="h6" gutterBottom>
            2. Review and save businesses
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            {leadsCopy.generatedLeadsSubtitle}
          </Typography>
          <Stack spacing={1}>
            {businessRows.map((row) => {
              const checked = selectedBusinessRowIds.includes(row.id);
              return (
                <Paper
                  key={row.id}
                  variant="outlined"
                  sx={{ p: 1.5, display: 'flex', alignItems: 'flex-start', gap: 1.5 }}
                >
                  <Checkbox
                    size="small"
                    checked={checked}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...selectedBusinessRowIds, row.id]
                        : selectedBusinessRowIds.filter((x) => x !== row.id);
                      setSelectedBusinessRowIds(next);
                    }}
                  />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="subtitle2">{row.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {row.website || 'No website'} · {row.industry || 'Unknown industry'} ·{' '}
                      {row.country || 'Unknown country'}
                    </Typography>
                    {row.revenueRange && (
                      <Typography variant="body2" color="text.secondary">
                        Revenue: {row.revenueRange}
                      </Typography>
                    )}
                  </Box>
                </Paper>
              );
            })}
          </Stack>
          <FormControlLabel
            sx={{ mt: 1 }}
            control={
              <Checkbox
                checked={
                  selectedBusinessRowIds.length > 0 &&
                  selectedBusinessRowIds.length === businessRows.length
                }
                indeterminate={
                  selectedBusinessRowIds.length > 0 &&
                  selectedBusinessRowIds.length < businessRows.length
                }
                onChange={(e) =>
                  setSelectedBusinessRowIds(
                    e.target.checked ? businessRows.map((r) => r.id) : []
                  )
                }
              />
            }
            label="Select all businesses"
          />
          <Box sx={{ mt: 2 }}>
            <Button
              variant="contained"
              color="secondary"
              onClick={handleSaveSelectedBusinessesAndGeneratePeople}
              disabled={loading || selectedBusinessRowIds.length === 0}
            >
              Save selected and generate people leads
            </Button>
          </Box>
        </Box>
      )}

      {/* Step 3: People table and email workflow */}
      {peopleRows.length > 0 && (
        <>
          <Divider sx={{ my: 2 }} />
          <Box>
            <Typography variant="h6" gutterBottom>
              3. People leads
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {peopleCopy.subtitle}
            </Typography>
            <Stack spacing={2}>
              {Array.from(
                peopleRows.reduce((map, row) => {
                  const key = row.businessName || 'Unknown business';
                  if (!map.has(key)) {
                    map.set(key, [] as PersonRow[]);
                  }
                  map.get(key)!.push(row);
                  return map;
                }, new Map<string, PersonRow[]>())
              ).map(([businessName, rows]) => (
                <Box key={businessName}>
                  <Typography variant="subtitle1" sx={{ mb: 1 }}>
                    {businessName}
                  </Typography>
                  <Stack spacing={1}>
                    {rows.map((row) => {
                      const checked = selectedPeopleIds.includes(row.id);
                      return (
                        <Paper
                          key={row.id}
                          variant="outlined"
                          sx={{
                            p: 1.5,
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: 1.5,
                          }}
                        >
                          <Checkbox
                            size="small"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...selectedPeopleIds, row.id]
                                : selectedPeopleIds.filter((x) => x !== row.id);
                              setSelectedPeopleIds(next);
                            }}
                          />
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="subtitle2">
                              {row.fullName || 'Unknown contact'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {row.roleTitle || 'Unknown title'} ·{' '}
                              {row.department || 'Unknown dept'}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {row.email || 'No email'}{' '}
                              {row.linkedinUrl ? `· ${row.linkedinUrl}` : ''}
                            </Typography>
                            {row.relevanceReason && (
                              <Typography variant="body2" color="text.secondary">
                                Reason: {row.relevanceReason}
                              </Typography>
                            )}
                          </Box>
                        </Paper>
                      );
                    })}
                  </Stack>
                </Box>
              ))}
            </Stack>
            <FormControlLabel
              sx={{ mt: 1 }}
              control={
                <Checkbox
                  checked={
                    selectedPeopleIds.length > 0 &&
                    selectedPeopleIds.length === peopleRows.length
                  }
                  indeterminate={
                    selectedPeopleIds.length > 0 &&
                    selectedPeopleIds.length < peopleRows.length
                  }
                  onChange={(e) =>
                    setSelectedPeopleIds(
                      e.target.checked
                        ? peopleRows.map((r) => r.id as string)
                        : []
                    )
                  }
                />
              }
              label="Select all contacts"
            />
            <Box sx={{ mt: 2 }}>
              <Button
                variant="contained"
                color="primary"
                onClick={handleEmailSelectedLeads}
                disabled={loading || selectedPeopleIds.length === 0}
              >
                Start email workflow
              </Button>
            </Box>
          </Box>

          <Alert severity="info" sx={{ mt: 2 }}>
            <AlertTitle>Email workflow details</AlertTitle>
            {emailCopy.title}. Emails introduce Askable as a voice-led agentic automation
            platform, include a personalized demo link generated via the internal
            demo endpoint, and enroll contacts into a MailerLite automation with
            3-day and 5-day follow-ups. You can update copy and sequences inside
            MailerLite without changing this UI.
          </Alert>
        </>
      )}
    </Box>
  );
}

