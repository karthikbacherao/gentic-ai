'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  FormControlLabel,
  IconButton,
  Link as MuiLink,
  Paper,
  Stack,
  Step,
  StepLabel,
  Stepper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import Link from 'next/link';
import { PIPELINE_STAGES } from '@/lib/constants';
import { stageLabels, studioCopy, studioIds } from '@/cms/studio';
import { StatusChip } from '@/components/StatusChip';

type ProjectPayload = {
  dryRun?: boolean;
  project: {
    id: string;
    title: string;
    pitch: string;
    tier: string;
    slug: string;
    githubRepo: string | null;
    githubUrl: string | null;
    pgSchema: string;
    stage: string;
    status: string;
    vercelAppUrl?: string | null;
    vercelDeploymentUrl?: string | null;
    vercelDeploymentId?: string | null;
    vercelDeploymentStatus?: string | null;
    recursiveSelfImprovement?: boolean;
    rsiTimezone?: string | null;
    rsiReleaseVersion?: number;
    rsiStatus?: string | null;
    rsiLastError?: string | null;
    rsiLastRunAt?: string | null;
    rsiNextRunAt?: string | null;
  };
  artifacts: Array<{ kind: string; path: string }>;
  agentRuns: Array<{
    id: string;
    stage: string;
    status: string;
    cursorAgentId: string | null;
    runId: string | null;
    prUrl?: string | null;
  }>;
  buildTasks: Array<{
    taskKey: string;
    title: string;
    ownerAgent: string | null;
    status: string;
  }>;
  features?: Array<{
    featureKey: string;
    title: string;
    description: string;
    status: string;
    priority: number;
  }>;
  rsiReleases?: Array<{
    version: number;
    status: string;
    featureKeys: string[];
    releaseDocPath: string | null;
    prUrl: string | null;
    error: string | null;
    startedAt: string;
    finishedAt: string | null;
  }>;
};

function canAutoAdvance(status: string, stage: string): boolean {
  if (status === 'completed' || status === 'failed') return false;
  // Manual gates: Build app launch + Publish
  if (stage === 'publish') return false;
  if (stage === 'implement' && (status === 'ready' || status === 'draft')) return false;
  return true;
}

function isActiveStatus(status: string): boolean {
  return status === 'running' || status === 'publishing';
}

function ProjectStatusBadge({
  status,
  busy,
  detail,
}: {
  status: string;
  busy: boolean;
  detail?: string | null;
}) {
  const showSpinner = busy || isActiveStatus(status);
  return (
    <Stack direction="row" spacing={1} alignItems="center">
      {showSpinner ? <CircularProgress size={16} thickness={5} color="primary" /> : null}
      <StatusChip status={status} label={detail ? `${status} · ${detail}` : status} />
    </Stack>
  );
}

export default function ProjectDashboard({ projectId }: { projectId: string }) {
  const [data, setData] = React.useState<ProjectPayload | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [pipelineMessage, setPipelineMessage] = React.useState<string | null>(null);
  const [awaitingAgent, setAwaitingAgent] = React.useState(false);
  const autoPipelineKeyRef = React.useRef<string | null>(null);

  const load = React.useCallback(async (): Promise<ProjectPayload | null> => {
    const response = await fetch(`/api/projects/${projectId}`);
    const body = (await response.json()) as ProjectPayload & { error?: string; success?: boolean };
    if (!response.ok) {
      setError(body.error || 'Failed to load project');
      return null;
    }
    setData(body);
    setError(null);
    return body;
  }, [projectId]);

  React.useEffect(() => {
    load().catch(() => setError('Failed to load project'));
  }, [load]);

  const advanceOnce = React.useCallback(async (): Promise<ProjectPayload | null> => {
    try {
      const response = await fetch(`/api/projects/${projectId}/advance`, { method: 'POST' });
      const body = (await response.json()) as {
        success?: boolean;
        error?: string;
        message?: string;
      };
      // Always re-fetch so chips match server (e.g. status → failed after agent error).
      const refreshed = await load();
      if (!response.ok) {
        // Allow a later auto/manual retry (timeouts used to leave stage:status keyed forever).
        autoPipelineKeyRef.current = null;
        setError(body.error || 'Advance failed');
        return null;
      }
      if (body.message) setPipelineMessage(body.message);
      return refreshed;
    } catch (err) {
      autoPipelineKeyRef.current = null;
      setError(err instanceof Error ? err.message : 'Advance failed');
      await load();
      return null;
    }
  }, [load, projectId]);

  const pollPublishStatus = React.useCallback(async (): Promise<ProjectPayload | null> => {
    const response = await fetch(`/api/projects/${projectId}/publish-status`);
    const body = (await response.json()) as {
      success?: boolean;
      error?: string;
      message?: string;
      project?: ProjectPayload['project'];
    };
    const refreshed = await load();
    if (!response.ok) {
      setError(body.error || 'Failed to poll publish status');
      return null;
    }
    if (body.message) setPipelineMessage(body.message);
    return refreshed;
  }, [load, projectId]);

  const pollAgentStatus = React.useCallback(async (): Promise<ProjectPayload | null> => {
    const response = await fetch(`/api/projects/${projectId}/agent-status`);
    const body = (await response.json()) as {
      success?: boolean;
      error?: string;
      message?: string;
    };
    const refreshed = await load();
    if (!response.ok) {
      setError(body.error || 'Failed to poll agent status');
      return null;
    }
    if (body.message) setPipelineMessage(body.message);
    return refreshed;
  }, [load, projectId]);

  const pollRsiStatus = React.useCallback(async (): Promise<ProjectPayload | null> => {
    const response = await fetch(`/api/projects/${projectId}/rsi`);
    const body = (await response.json()) as {
      success?: boolean;
      error?: string;
      message?: string;
    };
    const refreshed = await load();
    if (!response.ok) {
      setError(body.error || 'Failed to poll RSI status');
      return null;
    }
    if (body.message) setPipelineMessage(body.message);
    return refreshed;
  }, [load, projectId]);

  const toggleRsi = React.useCallback(
    async (enabled: boolean) => {
      setBusy(true);
      setError(null);
      try {
        const response = await fetch(`/api/projects/${projectId}/rsi`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ recursiveSelfImprovement: enabled }),
        });
        const body = (await response.json()) as { success?: boolean; error?: string; message?: string };
        await load();
        if (!response.ok) {
          setError(body.error || 'Failed to update Recursive Self Improvement');
          return;
        }
        if (body.message) setPipelineMessage(body.message);
      } catch {
        setError('Failed to update Recursive Self Improvement');
      } finally {
        setBusy(false);
      }
    },
    [load, projectId],
  );

  const runRsiNow = React.useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/rsi`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ runNow: true }),
      });
      const body = (await response.json()) as { success?: boolean; error?: string; message?: string };
      await load();
      if (!response.ok) {
        setError(body.error || 'Failed to start RSI cycle');
        return;
      }
      if (body.message) setPipelineMessage(body.message);
    } catch {
      setError('Failed to start RSI cycle');
    } finally {
      setBusy(false);
    }
  }, [load, projectId]);

  const runAutoPipeline = React.useCallback(async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      let current = data;
      for (let i = 0; i < PIPELINE_STAGES.length + 2; i += 1) {
        if (!current) break;
        if (current.project.status === 'completed') break;
        if (current.project.stage === 'publish') break;
        if (
          current.project.stage === 'implement' &&
          (current.project.status === 'ready' || current.project.status === 'draft')
        ) {
          break;
        }
        if (i > 0 && current.project.status === 'failed') break;
        if ((current.agentRuns || []).some((r) => r.status === 'running')) break;
        const next = await advanceOnce();
        if (!next) {
          autoPipelineKeyRef.current = null;
          break;
        }
        current = next;
        if ((current.agentRuns || []).some((r) => r.status === 'running')) break;
        if (current.project.status === 'completed' || current.project.stage === 'publish') break;
      }
    } catch (err) {
      autoPipelineKeyRef.current = null;
      setError(err instanceof Error ? err.message : 'Pipeline failed');
    } finally {
      setBusy(false);
    }
  }, [advanceOnce, busy, data]);

  // Auto-start / resume after questionnaire (and after async agent stages finalize).
  React.useEffect(() => {
    if (!data || busy || awaitingAgent) return;
    if ((data.agentRuns || []).some((r) => r.status === 'running')) return;
    if (!canAutoAdvance(data.project.status, data.project.stage)) return;
    const key = `${data.project.stage}:${data.project.status}`;
    if (autoPipelineKeyRef.current === key) return;
    autoPipelineKeyRef.current = key;
    void runAutoPipeline();
  }, [awaitingAgent, busy, data, runAutoPipeline]);

  // Clear optimistic awaiting once server shows an in-flight/terminal implement run, or we left the stage.
  React.useEffect(() => {
    if (!awaitingAgent || !data) return;
    const runs = data.agentRuns || [];
    const hasRunningImplement = runs.some(
      (r) => r.stage === 'implement' && r.status === 'running',
    );
    const leftImplement =
      data.project.stage !== 'implement' ||
      data.project.status === 'failed' ||
      data.project.status === 'awaiting_publish' ||
      data.project.status === 'publishing' ||
      data.project.status === 'completed';
    if (hasRunningImplement || leftImplement) {
      setAwaitingAgent(false);
    }
  }, [awaitingAgent, data]);

  // Safety: don't leave Launch disabled forever if the server never recorded a run.
  React.useEffect(() => {
    if (!awaitingAgent) return;
    const timer = window.setTimeout(() => setAwaitingAgent(false), 3 * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [awaitingAgent]);

  const hasRunningAgentRun = Boolean(
    data?.agentRuns?.some((r) => r.status === 'running'),
  );

  // Poll Cursor while an agent run is in flight (also covers Cloud Run request timeouts).
  React.useEffect(() => {
    if (!data) return;
    const needsAgentPoll =
      awaitingAgent || hasRunningAgentRun || data.project.status === 'running';
    if (!needsAgentPoll) return;
    if (data.project.stage === 'publish') return;

    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      if (hasRunningAgentRun) {
        await pollAgentStatus();
      } else {
        await load();
      }
    };
    void tick();
    const id = window.setInterval(() => {
      void tick();
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [
    data?.project.stage,
    data?.project.status,
    hasRunningAgentRun,
    awaitingAgent,
    load,
    pollAgentStatus,
  ]);

  // Poll RSI while a daily release cycle is in flight (covers Studio wait timeouts).
  React.useEffect(() => {
    if (!data) return;
    if (data.project.rsiStatus !== 'running') return;

    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      await pollRsiStatus();
    };
    void tick();
    const id = window.setInterval(() => {
      void tick();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [data?.project.rsiStatus, pollRsiStatus]);

  // Poll Vercel while publishing
  React.useEffect(() => {
    if (!data) return;
    if (data.project.stage !== 'publish' || data.project.status !== 'publishing') return;
    if (!data.project.vercelDeploymentId && !data.dryRun) return;

    let cancelled = false;
    const tick = async () => {
      if (cancelled) return;
      await pollPublishStatus();
    };
    void tick();
    const id = window.setInterval(() => {
      void tick();
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [
    data?.project.stage,
    data?.project.status,
    data?.project.vercelDeploymentId,
    data?.dryRun,
    pollPublishStatus,
  ]);

  async function advance() {
    const launchingImplement =
      data?.project.stage === 'implement' &&
      data.project.status === 'ready' &&
      !(data.agentRuns || []).some(
        (r) =>
          r.stage === 'implement' &&
          (r.status === 'running' || r.status === 'finished' || r.status === 'completed'),
      );
    if (launchingImplement) setAwaitingAgent(true);
    setBusy(true);
    setError(null);
    try {
      await advanceOnce();
    } finally {
      setBusy(false);
    }
  }

  if (!data) {
    if (error) {
      return (
        <Box sx={{ p: 2 }}>
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
          <Button component={Link} href="/" variant="outlined">
            Back to projects
          </Button>
        </Box>
      );
    }
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  const { project, buildTasks, agentRuns, artifacts } = data;
  const dryRun = Boolean(data.dryRun);
  const awaitingPublish = project.stage === 'publish' && project.status === 'awaiting_publish';
  const publishing = project.stage === 'publish' && project.status === 'publishing';
  const canRepublish = project.stage === 'publish' && project.status === 'completed';
  const implementFinishedStuck =
    project.stage === 'implement' &&
    (agentRuns || []).some(
      (r) => r.stage === 'implement' && (r.status === 'finished' || r.status === 'completed'),
    );
  const implementReady =
    project.stage === 'implement' &&
    project.status === 'ready' &&
    !busy &&
    !awaitingAgent &&
    !implementFinishedStuck &&
    !(agentRuns || []).some((r) => r.stage === 'implement' && r.status === 'running');
  const implementRunning =
    project.stage === 'implement' &&
    !implementFinishedStuck &&
    (busy ||
      awaitingAgent ||
      (agentRuns || []).some((r) => r.stage === 'implement' && r.status === 'running'));
  const pipelineRunning =
    busy ||
    awaitingAgent ||
    implementRunning ||
    publishing ||
    (isActiveStatus(project.status) && project.stage !== 'publish');
  const activeStep = Math.max(0, PIPELINE_STAGES.indexOf(project.stage as (typeof PIPELINE_STAGES)[number]));
  const latestImplement = [...(agentRuns || [])].find((r) => r.stage === 'implement');
  const finishedImplement = [...(agentRuns || [])].find(
    (r) => r.stage === 'implement' && (r.status === 'finished' || r.status === 'completed'),
  );
  const appUrl = project.vercelAppUrl || project.vercelDeploymentUrl || null;

  return (
    <Box id={studioIds.project.page}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="overline" component={Link} href="/" style={{ textDecoration: 'none' }}>
            ← Projects
          </Typography>
          <Typography variant="h4">{project.title}</Typography>
          <Typography color="text.secondary">{project.pitch}</Typography>
          <Stack direction="row" spacing={1} sx={{ mt: 1 }} flexWrap="wrap" useFlexGap alignItems="center">
            <Chip size="small" label={`tier: ${project.tier}`} />
            <Chip size="small" label={`slug: ${project.slug}`} />
            <Chip size="small" label={`schema: ${project.pgSchema}`} />
            <ProjectStatusBadge
              status={project.status}
              busy={pipelineRunning}
              detail={
                publishing
                  ? project.vercelDeploymentStatus || 'BUILDING'
                  : busy
                    ? stageLabels[project.stage] || project.stage
                    : null
              }
            />
          </Stack>
        </Box>
        {awaitingPublish || canRepublish ? (
          <Button id={studioIds.project.publish} variant="contained" disabled={busy} onClick={advance}>
            {canRepublish ? 'Re-publish / link Git' : studioCopy.publish}
          </Button>
        ) : implementFinishedStuck ? (
          <Button id={studioIds.project.runPipeline} variant="contained" disabled={busy} onClick={advance}>
            Finalize Build app → Publish
          </Button>
        ) : publishing ? (
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minHeight: 36 }}>
            <CircularProgress size={18} thickness={5} />
            <Typography variant="body2" color="text.secondary">
              Publishing to Vercel…
            </Typography>
          </Stack>
        ) : implementReady ? (
          <Button id={studioIds.project.runPipeline} variant="contained" disabled={busy} onClick={advance}>
            Launch Build app agent
          </Button>
        ) : implementRunning ? (
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minHeight: 36 }}>
            <CircularProgress size={18} thickness={5} />
            <Typography variant="body2" color="text.secondary">
              Build app agent running…
            </Typography>
          </Stack>
        ) : pipelineRunning ? (
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ minHeight: 36 }}>
            <CircularProgress size={18} thickness={5} />
            <Typography variant="body2" color="text.secondary">
              {stageLabels[project.stage] || project.stage}…
            </Typography>
          </Stack>
        ) : project.status === 'failed' ? (
          <Button
            id={studioIds.project.runPipeline}
            variant="outlined"
            color="error"
            onClick={() => {
              autoPipelineKeyRef.current = null;
              void runAutoPipeline();
            }}
          >
            Retry pipeline
          </Button>
        ) : project.status === 'completed' ? null : (
          <Button id={studioIds.project.runPipeline} variant="contained" disabled={busy} onClick={advance}>
            {studioCopy.runPipeline}
          </Button>
        )}
      </Stack>

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      {pipelineMessage ? (
        <Alert severity="info" sx={{ mb: 2 }} onClose={() => setPipelineMessage(null)}>
          {pipelineMessage}
        </Alert>
      ) : null}

      {dryRun && pipelineRunning ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
          {studioCopy.dryRunHint}
        </Typography>
      ) : null}

      {implementFinishedStuck ? (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Build app already finished
          {finishedImplement?.cursorAgentId ? (
            <>
              {' '}
              (<code>{finishedImplement.cursorAgentId}</code>)
            </>
          ) : null}
          {finishedImplement?.prUrl ? (
            <>
              {' '}
              —{' '}
              <a href={finishedImplement.prUrl} target="_blank" rel="noreferrer">
                open PR
              </a>
            </>
          ) : null}
          , but the project never advanced to Publish (often a draft-PR merge or request timeout). Click{' '}
          <strong>Finalize Build app → Publish</strong> to merge and continue — do not launch another Build app.
        </Alert>
      ) : null}

      {implementReady ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Specs are ready. Click <strong>Launch Build app agent</strong> (or wait for auto-advance) to start it. The agent
          must run <code>db:migrate</code>, seed demo login, then <code>npm run build</code> before you publish.
        </Alert>
      ) : null}

      {implementRunning ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          Waiting on the Build app Cloud Agent
          {latestImplement?.cursorAgentId ? (
            <>
              {' '}
              (<code>{latestImplement.cursorAgentId}</code>)
            </>
          ) : null}
          . Check{' '}
          <a href="https://cursor.com/agents" target="_blank" rel="noreferrer">
            cursor.com/agents
          </a>{' '}
          for live output.
        </Alert>
      ) : null}

      {awaitingPublish ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          {studioCopy.publishHint}
          {project.githubUrl ? (
            <>
              {' '}
              Repo:{' '}
              <a href={project.githubUrl} target="_blank" rel="noreferrer">
                {project.githubRepo}
              </a>
            </>
          ) : null}
        </Alert>
      ) : null}

      {publishing || (project.stage === 'publish' && project.status === 'completed' && appUrl) ? (
        <Alert
          severity={project.status === 'completed' ? 'success' : 'info'}
          sx={{ mb: 2 }}
          id={studioIds.project.appLink}
        >
          {publishing ? (
            <>
              Vercel deployment in progress
              {project.vercelDeploymentStatus ? ` (${project.vercelDeploymentStatus})` : ''}.
              {appUrl ? (
                <>
                  {' '}
                  Preview:{' '}
                  <MuiLink href={appUrl} target="_blank" rel="noreferrer">
                    {appUrl}
                  </MuiLink>
                </>
              ) : null}
            </>
          ) : (
            <>
              App published:{' '}
              <MuiLink href={appUrl!} target="_blank" rel="noreferrer">
                {appUrl}
              </MuiLink>
            </>
          )}
        </Alert>
      ) : null}

      <Paper variant="outlined" id={studioIds.project.rsi} sx={{ p: 2, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" useFlexGap spacing={2}>
          <Box sx={{ flex: 1, minWidth: 240 }}>
            <Stack direction="row" alignItems="center" spacing={0.5} sx={{ mb: 0.5 }}>
              <Typography variant="h6">Recursive Self Improvement</Typography>
              <Tooltip title={studioCopy.rsiTooltip} arrow enterTouchDelay={0}>
                <IconButton size="small" aria-label="About Recursive Self Improvement">
                  <InfoOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              {studioCopy.rsiProjectHint}
            </Typography>
            <FormControlLabel
              control={
                <Switch
                  checked={Boolean(project.recursiveSelfImprovement)}
                  onChange={(e) => void toggleRsi(e.target.checked)}
                  disabled={busy || project.rsiStatus === 'running'}
                  color="primary"
                />
              }
              label={studioCopy.rsiLabel}
            />
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mt: 1 }}>
              {project.rsiStatus ? <Chip size="small" label={`status: ${project.rsiStatus}`} /> : null}
              {typeof project.rsiReleaseVersion === 'number' && project.rsiReleaseVersion > 0 ? (
                <Chip size="small" label={`version: v${project.rsiReleaseVersion}`} />
              ) : null}
              {project.rsiNextRunAt ? (
                <Chip size="small" label={`next: ${new Date(project.rsiNextRunAt).toLocaleString()}`} />
              ) : null}
              {project.rsiLastRunAt ? (
                <Chip size="small" variant="outlined" label={`last: ${new Date(project.rsiLastRunAt).toLocaleString()}`} />
              ) : null}
            </Stack>
            {project.rsiLastError ? (
              <Alert severity="warning" sx={{ mt: 1.5 }}>
                {project.rsiLastError}
              </Alert>
            ) : null}
          </Box>
          <Button
            id={studioIds.project.rsiRunNow}
            variant="outlined"
            disabled={
              busy ||
              !project.recursiveSelfImprovement ||
              project.stage !== 'publish' ||
              project.rsiStatus === 'running'
            }
            onClick={() => void runRsiNow()}
          >
            Run RSI now
          </Button>
        </Stack>

        {(data.features || []).length > 0 ? (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              Feature backlog
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Feature</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Priority</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(data.features || []).slice(0, 20).map((feature) => (
                  <TableRow key={feature.featureKey}>
                    <TableCell>{feature.featureKey}</TableCell>
                    <TableCell>{feature.title}</TableCell>
                    <TableCell>
                      <StatusChip status={feature.status} />
                    </TableCell>
                    <TableCell>{feature.priority}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        ) : null}

        {(data.rsiReleases || []).length > 0 ? (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" gutterBottom>
              RSI releases
            </Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Version</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Features</TableCell>
                  <TableCell>Doc</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(data.rsiReleases || []).slice(0, 10).map((release) => (
                  <TableRow key={release.version}>
                    <TableCell>v{release.version}</TableCell>
                    <TableCell>
                      <StatusChip status={release.status} />
                    </TableCell>
                    <TableCell>{(release.featureKeys || []).join(', ') || '—'}</TableCell>
                    <TableCell>{release.releaseDocPath || '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Box>
        ) : null}
      </Paper>

      <Paper variant="outlined" id={studioIds.project.stages} sx={{ p: 2, mb: 3 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
          <Typography variant="h6">{studioCopy.projectTitle}</Typography>
          <ProjectStatusBadge
            status={project.status}
            busy={pipelineRunning}
            detail={publishing ? project.vercelDeploymentStatus : null}
          />
        </Stack>
        <Stepper activeStep={activeStep} alternativeLabel>
          {PIPELINE_STAGES.map((stage) => (
            <Step key={stage} completed={PIPELINE_STAGES.indexOf(stage) < activeStep || project.status === 'completed'}>
              <StepLabel>{stageLabels[stage] || stage}</StepLabel>
            </Step>
          ))}
        </Stepper>
      </Paper>

      <Paper variant="outlined" id={studioIds.project.buildPlan} sx={{ p: 2, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Build plan
        </Typography>
        {buildTasks.length === 0 ? (
          <Typography color="text.secondary">
            {pipelineRunning ? 'Generating build plan…' : 'Pipeline will generate the build plan.'}
          </Typography>
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Task</TableCell>
                <TableCell>Title</TableCell>
                <TableCell>Owner</TableCell>
                <TableCell>Status</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {buildTasks.map((task) => (
                <TableRow key={task.taskKey}>
                  <TableCell>{task.taskKey}</TableCell>
                  <TableCell>{task.title}</TableCell>
                  <TableCell>{task.ownerAgent || '—'}</TableCell>
                  <TableCell>
                    <StatusChip status={task.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Paper>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" gutterBottom>
            Agent runs
          </Typography>
          {agentRuns.length === 0 ? (
            <Typography color="text.secondary">No runs yet.</Typography>
          ) : (
            agentRuns.map((run) => (
              <Box key={run.id} sx={{ mb: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="body2">
                    <strong>{run.stage}</strong>
                  </Typography>
                  <StatusChip status={run.status} />
                </Stack>
                <Typography variant="caption" color="text.secondary">
                  agent={run.cursorAgentId || '—'} run={run.runId || '—'}
                  {run.prUrl ? (
                    <>
                      {' '}
                      ·{' '}
                      <a href={run.prUrl} target="_blank" rel="noreferrer">
                        PR
                      </a>
                    </>
                  ) : null}
                </Typography>
              </Box>
            ))
          )}
        </Paper>
        <Paper variant="outlined" sx={{ p: 2, flex: 1 }}>
          <Typography variant="h6" gutterBottom>
            Artifacts (agent-native)
          </Typography>
          {artifacts.length === 0 ? (
            <Typography color="text.secondary">No artifacts yet.</Typography>
          ) : (
            artifacts.map((a) => (
              <Typography key={`${a.kind}-${a.path}`} variant="body2" sx={{ mb: 0.5 }}>
                <strong>{a.kind}</strong>: {a.path}
              </Typography>
            ))
          )}
          {project.githubUrl ? (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Repo:{' '}
              <a href={project.githubUrl} target="_blank" rel="noreferrer">
                {project.githubRepo}
              </a>
            </Typography>
          ) : null}
          {appUrl ? (
            <Typography variant="body2" sx={{ mt: 1 }}>
              App:{' '}
              <a href={appUrl} target="_blank" rel="noreferrer">
                {appUrl}
              </a>
            </Typography>
          ) : null}
        </Paper>
      </Stack>
    </Box>
  );
}
