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
import { adminFetch } from '@/lib/admin/admin-fetch';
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

type IngestJob = { id: string; status: string };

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
  const { user, getAuthHeaders, switchTenant } = useAuth();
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

  const refresh = React.useCallback(async () => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [agentData, colData, jobData] = await Promise.all([
        adminFetch<{ agents: AgentRow[] }>('/api/askable/admin/agents', headers),
        adminFetch<{ collections: Collection[]; bindings: Binding[] }>(
          '/api/askable/admin/knowledge/collections',
          headers,
        ),
        adminFetch<{ jobs: IngestJob[] }>('/api/askable/admin/knowledge/jobs?parentOnly=1&limit=20', headers),
      ]);
      setAgents(agentData.agents ?? []);
      setCollections(colData.collections ?? []);
      setBindings(colData.bindings ?? []);
      setJobs(jobData.jobs ?? []);
    } catch {
      setAgents([]);
      setCollections([]);
      setBindings([]);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [getAuthHeaders, activeTenantId]);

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
  const runningJobs = jobs.filter((j) => ['RUNNING', 'QUEUED', 'PENDING'].includes(String(j.status).toUpperCase())).length;

  const hasWebsite = bindings.length > 0 || jobs.length > 0;
  const hasKnowledge =
    docCount > 0 ||
    knowledgeSkipped ||
    jobs.some((j) => ['SUCCEEDED', 'COMPLETED'].includes(String(j.status).toUpperCase()));
  const hasAgent = agents.length > 0;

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
      const added = await adminFetch<{ tenantId: string; domain: string; siteRootUrl: string }>(
        '/api/askable/admin/tenants',
        headers,
        {
          method: 'POST',
          body: JSON.stringify({ action: 'add-website', siteRootUrl: normalizedUrl }),
        },
      );

      await switchTenant(added.tenantId);

      const mode = askableKnowledgePage.crawlModes.find((m) => m.id === crawlMode);
      const defaultCol = collections.find((c) => c.isDefault) ?? collections[0];
      await adminFetch('/api/askable/admin/knowledge/crawl', getAuthHeaders(), {
        method: 'POST',
        body: JSON.stringify({
          siteRootUrl: added.siteRootUrl,
          crawlMode,
          maxPages:
            crawlMode === 'FULL_SITE'
              ? mode?.maxPages ?? undefined
              : askableLaunchWizard.defaultMaxPages,
          knowledgeCollectionId: defaultCol?.id,
        }),
      });
      setCrawlMessage({ type: 'success', text: 'Website crawl started. Ingestion jobs are running in the background.' });
      setWebsiteUrl('');
      setTimeout(() => {
        setWebsiteOpen(false);
        setCrawlMessage(null);
        refresh();
      }, 1500);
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
    },
    {
      step: '2',
      title: 'Connect Knowledge Sources',
      description: 'Optional — upload FAQs, manuals, or additional URLs.',
      disabled: !hasWebsite,
      completed: hasKnowledge,
      optional: true,
    },
    {
      step: '3',
      title: 'Create Your Agent',
      description: 'Configure role, channel, and persona for your voice agent.',
      disabled: !hasWebsite,
      completed: hasAgent,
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
              We will crawl your site via sitemap and index up to 25 pages for your agents.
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
