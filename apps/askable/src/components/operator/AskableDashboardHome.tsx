"use client";

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader, OnboardingStepCard } from '@repo/ui/dashboard';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { askableKnowledgePage, askableLaunchWizard } from '@/cms/askable-dashboard';
import {
  adminAgentsListPath,
  adminFetch,
  adminKnowledgeCollectionsPath,
  adminKnowledgeJobsPath,
} from '@/lib/admin/admin-fetch';
import { isIngestJobStillRunning } from '@/lib/admin/ingest-job-ui';
import {
  hasWebsiteOnboarding,
  markWebsiteOnboarding,
  mergeWebsiteCollection,
} from '@/lib/admin/onboarding-state';
import { AgentsGrid, type AgentRow } from '@/components/operator/AgentsGrid';

type Collection = {
  id: string;
  name: string;
  isDefault?: boolean;
  publication?: {
    sourceDocumentCount: number;
    sourceChunkCount: number;
  } | null;
};

type Binding = { id: string; canonicalUrl: string | null };

type IngestJob = {
  id: string;
  status: string;
  payload?: unknown;
  crawlCheckpoint?: { status?: string | null } | null;
};

type TenantRow = { id: string; domain: string | null };

const KNOWLEDGE_SKIP_KEY = 'askable-onboarding-knowledge-skipped';

function knowledgeSkipStorageKey(tenantId: string) {
  return `${KNOWLEDGE_SKIP_KEY}:${tenantId}`;
}

function normalizeSiteUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function AskableDashboardHome() {
  const { user, loading: authLoading, getAuthHeaders, switchTenant } = useAuth();
  const activeTenantId = user?.tenantId ?? '';
  const [loading, setLoading] = React.useState(true);
  const [agents, setAgents] = React.useState<AgentRow[]>([]);
  const [collections, setCollections] = React.useState<Collection[]>([]);
  const [bindings, setBindings] = React.useState<Binding[]>([]);
  const [jobs, setJobs] = React.useState<IngestJob[]>([]);
  const [knowledgeSkipped, setKnowledgeSkipped] = React.useState(false);

  const [websiteOpen, setWebsiteOpen] = React.useState(false);
  const [websiteUrl, setWebsiteUrl] = React.useState('');
  const [crawlMode, setCrawlMode] = React.useState<'BASIC' | 'SITEMAP' | 'FULL_SITE'>(
    askableLaunchWizard.defaultCrawlMode,
  );
  const [crawlSubmitting, setCrawlSubmitting] = React.useState(false);
  const [crawlMessage, setCrawlMessage] = React.useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [tenantHasDomain, setTenantHasDomain] = React.useState(false);

  const refresh = React.useCallback(async (options?: { silent?: boolean }) => {
    if (authLoading || !user) {
      return;
    }
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    const silent = options?.silent === true;
    if (!silent) {
      setLoading(true);
    }
    try {
      const [agentData, colData, jobData, tenantData] = await Promise.all([
        adminFetch<{ agents: AgentRow[] }>(adminAgentsListPath(user.tenantId), headers),
        adminFetch<{ collections: Collection[]; bindings: Binding[] }>(
          adminKnowledgeCollectionsPath(user.tenantId),
          headers,
        ),
        adminFetch<{ jobs: IngestJob[] }>(
          adminKnowledgeJobsPath(user.tenantId, { parentOnly: true, limit: 20 }),
          headers,
        ),
        adminFetch<{ tenants: TenantRow[] }>('/api/askable/admin/tenants', headers),
      ]);
      const mergedCollections = mergeWebsiteCollection(user.tenantId, colData.collections ?? []);
      setAgents(agentData.agents ?? []);
      setCollections(mergedCollections);
      setBindings(colData.bindings ?? []);
      setJobs(jobData.jobs ?? []);
      const activeTenant = (tenantData.tenants ?? []).find((t) => t.id === user.tenantId);
      setTenantHasDomain(Boolean(activeTenant?.domain));
    } catch {
      setAgents([]);
      setCollections([]);
      setBindings([]);
      setJobs([]);
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [authLoading, user, getAuthHeaders, activeTenantId]);

  React.useEffect(() => {
    refresh();
  }, [refresh]);

  React.useEffect(() => {
    if (!activeTenantId) return;
    setKnowledgeSkipped(localStorage.getItem(knowledgeSkipStorageKey(activeTenantId)) === '1');
  }, [activeTenantId]);

  const docCount = collections.reduce((n, c) => n + (c.publication?.sourceDocumentCount ?? 0), 0);
  const chunkCount = collections.reduce((n, c) => n + (c.publication?.sourceChunkCount ?? 0), 0);
  const activeAgents = agents.filter((a) => a.status === 'active').length;
  const runningJobs = jobs.filter((j) => isIngestJobStillRunning(j)).length;

  const hasWebsite =
    bindings.length > 0 ||
    collections.some((c) => c.isDefault || c.name.toLowerCase().includes('website')) ||
    jobs.length > 0 ||
    tenantHasDomain ||
    hasWebsiteOnboarding(activeTenantId);
  const websiteProcessing = hasWebsite && runningJobs > 0 && docCount === 0;
  const hasKnowledge = docCount > 0 || knowledgeSkipped || hasWebsite;
  const hasAgent = agents.length > 0;

  React.useEffect(() => {
    if (!websiteProcessing) return;
    const timer = window.setInterval(() => {
      void refresh({ silent: true });
    }, 8_000);
    return () => window.clearInterval(timer);
  }, [websiteProcessing, refresh]);

  const handleStartCrawl = async () => {
    const normalizedUrl = normalizeSiteUrl(websiteUrl);
    if (!normalizedUrl) return;

    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setCrawlMessage({
        type: 'error',
        text: 'Your session is missing or expired. Sign out and sign in again, then retry.',
      });
      return;
    }

    setCrawlSubmitting(true);
    setCrawlMessage(null);
    try {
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

      const mode = askableKnowledgePage.crawlModes.find((m) => m.id === crawlMode);
      const defaultCol = collections.find((c) => c.isDefault) ?? collections[0];
      await adminFetch('/api/askable/admin/knowledge/crawl', headers, {
        method: 'POST',
        body: JSON.stringify({
          siteRootUrl: added.siteRootUrl,
          crawlMode,
          maxPages:
            crawlMode === 'FULL_SITE'
              ? mode?.maxPages ?? undefined
              : askableLaunchWizard.defaultMaxPages,
          knowledgeCollectionId: added.knowledgeCollectionId ?? defaultCol?.id,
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
      setWebsiteUrl('');
      setWebsiteOpen(false);
      setCrawlMessage(null);
      setTenantHasDomain(true);
      if (added.knowledgeCollectionId) {
        setCollections((prev) =>
          mergeWebsiteCollection(added.tenantId, [
            ...prev,
            {
              id: added.knowledgeCollectionId!,
              name: 'Website Sources',
              isDefault: true,
            },
          ]),
        );
      }
      void refresh({ silent: true });
    } catch (e) {
      setCrawlMessage({
        type: 'error',
        text: e instanceof Error ? e.message : 'Failed to start crawl',
      });
    } finally {
      setCrawlSubmitting(false);
    }
  };

  const skipKnowledge = () => {
    if (user?.tenantId) {
      localStorage.setItem(knowledgeSkipStorageKey(user.tenantId), '1');
    }
    setKnowledgeSkipped(true);
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Overview" subtitle="Loading your workspace…" />
        <Stack spacing={2}>
          <Skeleton variant="rounded" height={100} />
          <Skeleton variant="rounded" height={200} />
        </Stack>
      </>
    );
  }

  if (hasAgent) {
    return (
      <>
        <PageHeader
          title="Overview"
          subtitle={`Welcome back${user?.name ? `, ${user.name.split(' ')[0]}` : ''}.`}
          actionButton={
            <Button
              component={Link}
              href="/askable/agent/create"
              variant="contained"
              startIcon={<AddIcon />}
            >
              Create agent
            </Button>
          }
        />

        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="overline" color="text.secondary">Agents</Typography>
                <Typography variant="h4">{agents.length}</Typography>
                <Typography variant="body2" color="text.secondary">{activeAgents} active</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="overline" color="text.secondary">Knowledge docs</Typography>
                <Typography variant="h4">{docCount}</Typography>
                <Typography variant="body2" color="text.secondary">{chunkCount} chunks indexed</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="overline" color="text.secondary">Website sources</Typography>
                <Typography variant="h4">{bindings.length}</Typography>
                <Typography variant="body2" color="text.secondary">{collections.length} collections</Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="overline" color="text.secondary">Ingest jobs</Typography>
                <Typography variant="h4">{jobs.length}</Typography>
                <Typography variant="body2" color="text.secondary">{runningJobs} in progress</Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>

        <Typography variant="h6" sx={{ mb: 1 }}>Your agents</Typography>
        <AgentsGrid
          agents={agents}
          emptyMessage={
            <>
              No agents yet. <Link href="/askable/agent/create">Create your first agent</Link>
            </>
          }
        />
      </>
    );
  }

  const steps = [
    {
      step: '1',
      title: 'Add a Website',
      description: 'Start a knowledge crawl from your primary website URL.',
      disabled: false,
      completed: hasWebsite,
      processing: websiteProcessing,
    },
    {
      step: '2',
      title: 'Connect Knowledge Sources',
      description: 'Optional — upload FAQs, manuals, or additional URLs.',
      disabled: !hasWebsite,
      completed: hasKnowledge,
      processing: false,
      optional: true,
    },
    {
      step: '3',
      title: 'Create Your Agent',
      description: 'Configure role, channel, and persona for your voice agent.',
      disabled: !hasWebsite,
      completed: hasAgent,
      processing: false,
    },
  ];

  return (
    <>
      <PageHeader
        title="Let's Get You Started"
        subtitle="Follow these steps to launch your first AI agent."
      />
      <Stack direction="row" spacing={3} useFlexGap flexWrap="wrap">
        {steps.map((s) => (
          <Box key={s.step} sx={{ width: { xs: '100%', md: 'calc((100% - 48px) / 3)' } }}>
            <OnboardingStepCard
              stepNumber={s.step}
              title={s.title}
              description={s.description}
              disabled={s.disabled}
              completed={s.completed}
              processing={s.processing}
              processingNote={
                s.step === '1' && s.processing ? askableLaunchWizard.websiteProcessingNote : undefined
              }
              ctaComponent={
                s.completed ? (
                  <Button variant="outlined" color="success" disabled>
                    ✓ Completed
                  </Button>
                ) : s.step === '1' ? (
                  <Button variant="contained" onClick={() => setWebsiteOpen(true)}>
                    Add website
                  </Button>
                ) : s.step === '2' ? (
                  <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
                    <Button
                      variant="contained"
                      disabled={s.disabled}
                      component={Link}
                      href="/askable/knowledge"
                    >
                      Add sources
                    </Button>
                    <Button variant="text" disabled={s.disabled} onClick={skipKnowledge}>
                      Skip for now
                    </Button>
                  </Stack>
                ) : (
                  <Button
                    variant="contained"
                    disabled={s.disabled}
                    component={Link}
                    href="/askable/agent/create"
                  >
                    Create agent
                  </Button>
                )
              }
            />
          </Box>
        ))}
      </Stack>

      <Dialog open={websiteOpen} onClose={() => !crawlSubmitting && setWebsiteOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add website for knowledge ingestion</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {askableLaunchWizard.websiteCrawlDescription}
            </Typography>
            <TextField
              fullWidth
              label="Website URL"
              placeholder="https://example.com"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              disabled={crawlSubmitting}
            />
            <FormControl fullWidth disabled={crawlSubmitting}>
              <InputLabel>Crawl mode</InputLabel>
              <Select
                label="Crawl mode"
                value={crawlMode}
                onChange={(e) => setCrawlMode(e.target.value as typeof crawlMode)}
              >
                {askableKnowledgePage.crawlModes.map((m) => (
                  <MenuItem key={m.id} value={m.id}>
                    {m.label} — {m.description}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            {crawlMessage && <Alert severity={crawlMessage.type}>{crawlMessage.text}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWebsiteOpen(false)} disabled={crawlSubmitting}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleStartCrawl}
            disabled={!websiteUrl.trim() || crawlSubmitting}
            startIcon={crawlSubmitting ? <CircularProgress size={18} color="inherit" /> : undefined}
          >
            {crawlSubmitting ? 'Starting crawl…' : 'Start crawl'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
