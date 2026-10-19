import {
  buildReleaseDocMarkdown,
  buildRsiFeatureBacklogPrompt,
  buildRsiReleasePrompt,
} from '@/cms/prompts';
import {
  RSI_BACKLOG_SEED_COUNT,
  RSI_FEATURES_PER_RELEASE_MAX,
  RSI_FEATURES_PER_RELEASE_MIN,
} from '@/lib/constants';
import {
  fetchCloudAgentStatus,
  hashPrompt,
  isPersistedCursorAgentId,
  launchCloudAgent,
  type CloudAgentLaunchResult,
} from '@/lib/cursor/client';
import {
  getDatabaseService,
  type SecurityContext,
  type StudioFeatureRecord,
  type StudioProjectRecord,
  type StudioRsiReleaseRecord,
} from '@/lib/db';
import { isDryRun } from '@/lib/db/config';
import { maybeMergeAgentPullRequest } from '@/lib/github/pr-merge';
import { syncProjectPublish } from '@/lib/pipeline/orchestrator';
import { triggerVercelPublish } from '@/lib/platform/publish';
import { buildCloudAgentEnv } from '@/lib/platform/provision';
import {
  claimedRsiAgentRunIds,
  isTerminalAgentRunStatus,
  resolveRsiAgentRun,
} from '@/lib/rsi/resolve-agent-run';
import { computeNextRsiRunAt, defaultRsiTimezone, selectFeaturesForRelease } from '@/lib/rsi/schedule';

function projectContext(project: StudioProjectRecord): SecurityContext {
  return { tenantId: project.tenantId, userId: project.userId };
}

function slugifyFeatureKey(title: string, index: number): string {
  const base =
    title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || `feature-${index + 1}`;
  return base;
}

/** Local fallback when Cloud Agent backlog generation is unavailable. */
export function generateLocalFeatureBacklog(
  project: StudioProjectRecord,
  count: number = RSI_BACKLOG_SEED_COUNT,
): Array<{ featureKey: string; title: string; description: string; priority: number }> {
  const seeds = [
    {
      title: 'Richer agent system prompt + guardrails',
      description: `Tune the primary ${project.title} agent prompt, refusal rules, and tool-use policy.`,
      priority: 90,
    },
    {
      title: 'Knowledge collection refresh',
      description: 'Add crawl/upload sources and verify grounding answers cite tenant knowledge.',
      priority: 85,
    },
    {
      title: 'New domain workflow with HITL step',
      description: 'Ship a durable workflow definition plus a human approval step in the UI.',
      priority: 80,
    },
    {
      title: 'Operator dashboard insights',
      description: 'Add overview metrics and status chips for the core domain objects.',
      priority: 75,
    },
    {
      title: 'Memory-aware chat continuity',
      description: 'Wire session-context/memory query so follow-up turns retain tenant context.',
      priority: 70,
    },
    {
      title: 'Bulk actions for domain list',
      description: 'Allow multi-select + batch update/delete on the primary domain table.',
      priority: 65,
    },
    {
      title: 'Notification / webhook outbound tool',
      description: 'Add a platform-safe outbound webhook tool the agent can call on workflow events.',
      priority: 60,
    },
    {
      title: 'Settings for agent toggles',
      description: 'Expose per-tenant switches for agent capabilities without redeploying.',
      priority: 55,
    },
    {
      title: 'Audit trail for tool calls',
      description: 'Persist and display recent agent tool invocations for operators.',
      priority: 50,
    },
    {
      title: 'Empty-state onboarding checklist',
      description: 'Guide first-run setup: seed demo data, connect knowledge, try the agent.',
      priority: 45,
    },
    {
      title: 'Search + filters on primary list',
      description: 'Add server-backed search and status filters for the main domain list page.',
      priority: 40,
    },
    {
      title: 'Export CSV for domain records',
      description: 'Let operators export filtered domain rows for offline review.',
      priority: 35,
    },
    {
      title: 'Secondary agent specialist',
      description: 'Introduce a second specialist agent with a narrower tool/knowledge scope.',
      priority: 30,
    },
    {
      title: 'Scheduled workflow trigger',
      description: 'Document and wire a daily/interval workflow trigger for a recurring job.',
      priority: 25,
    },
  ];

  return seeds.slice(0, count).map((seed, index) => ({
    featureKey: slugifyFeatureKey(seed.title, index),
    title: seed.title,
    description: seed.description,
    priority: seed.priority,
  }));
}

function parseBacklogJson(text: string | undefined): Array<{
  featureKey: string;
  title: string;
  description?: string;
  priority?: number;
}> {
  if (!text) return [];
  const trimmed = text.trim();
  const start = trimmed.indexOf('[');
  const end = trimmed.lastIndexOf(']');
  if (start < 0 || end <= start) return [];
  try {
    const parsed = JSON.parse(trimmed.slice(start, end + 1)) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((item, index) => {
        if (!item || typeof item !== 'object') return null;
        const row = item as Record<string, unknown>;
        const title = String(row.title || '').trim();
        if (!title) return null;
        return {
          featureKey: String(row.featureKey || slugifyFeatureKey(title, index)),
          title,
          description: String(row.description || ''),
          priority: Number(row.priority) || 0,
        };
      })
      .filter(Boolean) as Array<{
      featureKey: string;
      title: string;
      description?: string;
      priority?: number;
    }>;
  } catch {
    return [];
  }
}

export async function ensureFeatureBacklog(
  context: SecurityContext,
  project: StudioProjectRecord,
): Promise<StudioFeatureRecord[]> {
  const db = getDatabaseService();
  const existing = (await db.listFeatures(context, project.id)).data || [];
  const pending = existing.filter((f) => f.status === 'pending' || f.status === 'selected');
  if (pending.length > 0 || existing.length > 0) {
    return existing;
  }

  const dryRun = isDryRun();
  let generated = generateLocalFeatureBacklog(project);
  if (!dryRun) {
    const env = buildCloudAgentEnv({
      slug: project.slug,
      schemaName: project.pgSchema,
      accessToken: project.platformAccessToken || `gpt_pending_${project.slug}`,
      baseUrl: process.env.GENTIC_PLATFORM_BASE_URL?.trim() || 'http://localhost:3000',
    });
    const result = await launchCloudAgent(
      {
        repoUrl: project.githubUrl || `https://github.com/gentic-ai/${project.slug}`,
        prompt: buildRsiFeatureBacklogPrompt(project),
        env,
        stage: 'rsi_backlog',
      },
      { dryRun: false, waitTimeoutMs: 3 * 60 * 1000 },
    );
    const parsed = parseBacklogJson(result.resultText);
    if (parsed.length >= RSI_FEATURES_PER_RELEASE_MIN) {
      generated = parsed.map((f, index) => ({
        featureKey: f.featureKey,
        title: f.title,
        description: f.description || '',
        priority: f.priority ?? 50 - index,
      }));
    }
  }

  const replaced = await db.replaceFeatures(
    context,
    project.id,
    generated.map((f, index) => ({
      featureKey: f.featureKey,
      title: f.title,
      description: f.description,
      status: 'pending',
      priority: f.priority,
      sortOrder: index,
    })),
  );

  await db.upsertArtifact(context, project.id, {
    kind: 'feature_backlog',
    path: 'docs/progress/feature-backlog.json',
    content: JSON.stringify(replaced.data || generated, null, 2),
  });

  return replaced.data || [];
}

export type RsiCycleResult = {
  project: StudioProjectRecord;
  message: string;
  releaseVersion?: number;
  featureKeys?: string[];
};

async function completeRsiRelease(input: {
  context: SecurityContext;
  project: StudioProjectRecord;
  release: StudioRsiReleaseRecord;
  agentResult: CloudAgentLaunchResult;
  agentRunId: string | null;
  dryRun: boolean;
}): Promise<RsiCycleResult> {
  const db = getDatabaseService();
  const { context, project, release, agentResult, agentRunId, dryRun } = input;
  const timezone = project.rsiTimezone || defaultRsiTimezone();
  const featureKeys = release.featureKeys || [];

  const merge = await maybeMergeAgentPullRequest({
    repoUrl: project.githubUrl,
    githubRepo: project.githubRepo,
    prUrl: agentResult.prUrl || release.prUrl,
    resultText: agentResult.resultText,
    dryRun: dryRun || Boolean(agentResult.dryRun),
  });

  for (const featureKey of featureKeys) {
    await db.updateFeature(context, project.id, featureKey, {
      status: 'done',
      releaseId: release.id,
    });
  }

  await db.updateRsiRelease(context, release.id, {
    status: 'finished',
    agentRunId,
    prUrl: agentResult.prUrl || release.prUrl,
    finishedAt: new Date().toISOString(),
    error: null,
  });

  const published = await triggerVercelPublish({
    slug: project.slug,
    schemaName: project.pgSchema,
    accessToken: project.platformAccessToken,
    githubRepo: project.githubRepo,
    githubUrl: project.githubUrl,
    dryRun,
  });

  const next = computeNextRsiRunAt(new Date(), timezone);
  let updatedProject = project;
  const updated = await db.updateProject(context, project.id, {
    rsiStatus: 'idle',
    rsiReleaseVersion: release.version,
    rsiLastRunAt: new Date().toISOString(),
    rsiNextRunAt: next.toISOString(),
    rsiLastError: null,
    status: published.deploymentId && !dryRun ? 'publishing' : 'completed',
    vercelProjectId: published.projectId ?? project.vercelProjectId,
    vercelDeploymentId: published.deploymentId ?? project.vercelDeploymentId,
    vercelDeploymentUrl: published.deploymentUrl ?? project.vercelDeploymentUrl,
    vercelAppUrl: published.appUrl ?? project.vercelAppUrl,
    vercelDeploymentStatus: published.deploymentId ? 'BUILDING' : project.vercelDeploymentStatus,
  });
  updatedProject = updated.data || project;

  let publishMessage = published.message;
  if (published.deploymentId && !dryRun) {
    const synced = await syncProjectPublish(updatedProject);
    updatedProject = synced.project;
    publishMessage = synced.message;
  }

  const mergeNote = merge.message ? ` — ${merge.message}` : '';
  return {
    project: updatedProject,
    message: `RSI release v${release.version} finished (${featureKeys.join(', ')})${mergeNote}. ${publishMessage}`,
    releaseVersion: release.version,
    featureKeys,
  };
}

/**
 * If Studio timed out while an RSI Cloud Agent kept running, poll Cursor and
 * finalize (merge → publish) when the agent is finished.
 */
export async function syncInFlightRsiCycle(
  projectInput: StudioProjectRecord,
): Promise<RsiCycleResult | null> {
  if (projectInput.rsiStatus !== 'running') return null;

  const db = getDatabaseService();
  const context = projectContext(projectInput);
  const dryRun = isDryRun();
  const releases = (await db.listRsiReleases(context, projectInput.id)).data || [];
  let release = releases.find((r) => r.status === 'running');
  if (!release) {
    const next = computeNextRsiRunAt(new Date(), projectInput.rsiTimezone || defaultRsiTimezone());
    const updated = await db.updateProject(context, projectInput.id, {
      rsiStatus: 'idle',
      rsiLastError: 'Cleared stuck RSI running flag with no in-flight release',
      rsiNextRunAt: next.toISOString(),
    });
    return {
      project: updated.data || projectInput,
      message: 'Cleared stuck RSI running state (no open release)',
    };
  }

  const runs = (await db.listAgentRuns(context, projectInput.id)).data || [];
  const agentRun = resolveRsiAgentRun(
    release,
    runs,
    claimedRsiAgentRunIds(releases, release.id),
  );

  const agentId = agentRun?.cursorAgentId;
  if (!isPersistedCursorAgentId(agentId)) {
    return {
      project: projectInput,
      message: `RSI v${release.version} still waiting for Cursor agent id`,
      releaseVersion: release.version,
      featureKeys: release.featureKeys,
    };
  }

  if (agentRun && !release.agentRunId) {
    await db.updateRsiRelease(context, release.id, { agentRunId: agentRun.id });
    release = { ...release, agentRunId: agentRun.id };
  }

  if (dryRun) {
    return {
      project: projectInput,
      message: `RSI v${release.version} still running (${agentId})`,
      releaseVersion: release.version,
      featureKeys: release.featureKeys,
    };
  }

  let status: CloudAgentLaunchResult;
  if (agentRun && isTerminalAgentRunStatus(agentRun.status)) {
    status = {
      dryRun: false,
      agentId: agentId!,
      runId: agentRun.runId || 'unknown',
      status: agentRun.status === 'error' ? 'error' : 'finished',
      error: agentRun.error ?? undefined,
      prUrl: agentRun.prUrl,
    };
    if (!status.prUrl) {
      const remote = await fetchCloudAgentStatus(agentId!);
      status = { ...status, prUrl: remote.prUrl ?? status.prUrl, error: remote.error ?? status.error };
      await db.updateAgentRun(context, agentRun.id, {
        status: remote.status === 'running' ? agentRun.status : remote.status,
        cursorAgentId: remote.agentId,
        runId: remote.runId,
        error: remote.error ?? agentRun.error,
        prUrl: remote.prUrl ?? agentRun.prUrl,
      });
      if (remote.status === 'running') {
        status = remote;
      }
    }
  } else {
    status = await fetchCloudAgentStatus(agentId!);
    if (agentRun) {
      await db.updateAgentRun(context, agentRun.id, {
        status: status.status === 'running' ? 'running' : status.status,
        cursorAgentId: status.agentId,
        runId: status.runId,
        error: status.error ?? null,
        prUrl: status.prUrl ?? agentRun.prUrl,
      });
    }
  }

  if (status.status === 'running') {
    await db.updateRsiRelease(context, release.id, {
      prUrl: status.prUrl ?? release.prUrl,
    });
    return {
      project: projectInput,
      message: `RSI v${release.version} Cloud Agent still running (${status.agentId})`,
      releaseVersion: release.version,
      featureKeys: release.featureKeys,
    };
  }

  if (status.status === 'error') {
    const next = computeNextRsiRunAt(new Date(), projectInput.rsiTimezone || defaultRsiTimezone());
    await db.updateRsiRelease(context, release.id, {
      status: 'failed',
      error: status.error || 'Cloud agent failed',
      prUrl: status.prUrl ?? release.prUrl,
      finishedAt: new Date().toISOString(),
    });
    for (const featureKey of release.featureKeys || []) {
      await db.updateFeature(context, projectInput.id, featureKey, {
        status: 'pending',
        releaseId: null,
      });
    }
    const updated = await db.updateProject(context, projectInput.id, {
      rsiStatus: 'failed',
      rsiLastError: status.error || 'RSI Cloud Agent failed',
      rsiNextRunAt: next.toISOString(),
    });
    return {
      project: updated.data || projectInput,
      message: status.error || 'RSI Cloud Agent failed',
      releaseVersion: release.version,
      featureKeys: release.featureKeys,
    };
  }

  return completeRsiRelease({
    context,
    project: projectInput,
    release,
    agentResult: status,
    agentRunId: agentRun?.id ?? null,
    dryRun,
  });
}

/**
 * Run one Recursive Self Improvement daily cycle for a published project:
 * ensure backlog → pick 3–5 features → release doc → Cloud Agent build steps → merge → publish.
 */
export async function runRsiCycleForProject(
  projectInput: StudioProjectRecord,
  options?: { force?: boolean },
): Promise<RsiCycleResult> {
  const db = getDatabaseService();
  const context = projectContext(projectInput);
  const dryRun = isDryRun();

  let project = projectInput;
  if (!project.recursiveSelfImprovement && !options?.force) {
    return { project, message: 'Recursive Self Improvement is disabled for this project' };
  }
  if (project.stage !== 'publish') {
    return {
      project,
      message: 'RSI only runs after the app reaches the publish stage',
    };
  }

  if (project.rsiStatus === 'running') {
    const synced = await syncInFlightRsiCycle(project);
    if (synced) return synced;
    return { project, message: 'An RSI cycle is already running for this project' };
  }

  const timezone = project.rsiTimezone || defaultRsiTimezone();
  await db.updateProject(context, project.id, {
    rsiStatus: 'running',
    rsiLastError: null,
  });

  try {
    const features = await ensureFeatureBacklog(context, project);
    const pending = features.filter((f) => f.status === 'pending' || f.status === 'selected');
    const selected = selectFeaturesForRelease(
      pending,
      RSI_FEATURES_PER_RELEASE_MIN,
      RSI_FEATURES_PER_RELEASE_MAX,
    );
    if (selected.length === 0) {
      const next = computeNextRsiRunAt(new Date(), timezone);
      const updated = await db.updateProject(context, project.id, {
        rsiStatus: 'idle',
        rsiLastRunAt: new Date().toISOString(),
        rsiNextRunAt: next.toISOString(),
        rsiLastError: 'No pending features available after backlog generation',
      });
      return {
        project: updated.data || project,
        message: 'RSI skipped — no pending features to ship',
      };
    }

    const version = (project.rsiReleaseVersion || 0) + 1;
    const releaseDocPath = `docs/releases/v${version}-release.md`;
    const featureKeys = selected.map((f) => f.featureKey);
    const release = await db.createRsiRelease(context, project.id, {
      version,
      featureKeys,
      status: 'running',
      releaseDocPath,
    });

    for (const feature of selected) {
      await db.updateFeature(context, project.id, feature.featureKey, {
        status: 'in_progress',
        releaseId: release.data?.id ?? null,
      });
    }

    const releaseDoc = buildReleaseDocMarkdown({
      project,
      version,
      features: selected.map((f) => ({
        featureKey: f.featureKey,
        title: f.title,
        description: f.description,
      })),
      timezone,
    });
    await db.upsertArtifact(context, project.id, {
      kind: 'release_doc',
      path: releaseDocPath,
      content: releaseDoc,
    });

    const prompt = buildRsiReleasePrompt({
      project,
      version,
      features: selected.map((f) => ({
        featureKey: f.featureKey,
        title: f.title,
        description: f.description,
      })),
      releaseDocPath,
    });

    const env = buildCloudAgentEnv({
      slug: project.slug,
      schemaName: project.pgSchema,
      accessToken: project.platformAccessToken || `gpt_pending_${project.slug}`,
      baseUrl: process.env.GENTIC_PLATFORM_BASE_URL?.trim() || 'http://localhost:3000',
      includeDatabaseUrls: true,
    });

    const runRow = await db.createAgentRun(context, project.id, {
      stage: 'rsi_release',
      status: 'running',
      promptHash: hashPrompt(prompt),
    });

    const result = await launchCloudAgent(
      {
        repoUrl: project.githubUrl || `https://github.com/gentic-ai/${project.slug}`,
        prompt,
        env,
        stage: 'rsi_release',
      },
      {
        dryRun,
        onStarted: async ({ agentId, runId }) => {
          if (!runRow.data || !release.data) return;
          await db.updateAgentRun(context, runRow.data.id, {
            status: 'running',
            cursorAgentId: agentId,
            runId,
          });
          await db.updateRsiRelease(context, release.data.id, {
            status: 'running',
            agentRunId: runRow.data.id,
          });
        },
      },
    );

    if (runRow.data) {
      await db.updateAgentRun(context, runRow.data.id, {
        status: result.status === 'running' ? 'running' : result.status,
        cursorAgentId: result.agentId,
        runId: result.runId,
        error: result.error ?? null,
        prUrl: result.prUrl ?? null,
      });
    }

    if (result.status === 'error') {
      throw new Error(result.error || 'RSI Cloud Agent failed');
    }

    if (result.status === 'running') {
      await db.updateRsiRelease(context, release.data!.id, {
        status: 'running',
        agentRunId: runRow.data?.id ?? null,
        prUrl: result.prUrl ?? null,
      });
      const updated = await db.updateProject(context, project.id, {
        rsiStatus: 'running',
        rsiReleaseVersion: version,
      });
      return {
        project: updated.data || project,
        message: `RSI v${version} Cloud Agent launched (${result.agentId}) — Studio will finalize when the agent finishes`,
        releaseVersion: version,
        featureKeys,
      };
    }

    return completeRsiRelease({
      context,
      project,
      release: release.data!,
      agentResult: result,
      agentRunId: runRow.data?.id ?? null,
      dryRun,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'RSI cycle failed';
    const next = computeNextRsiRunAt(new Date(), project.rsiTimezone || defaultRsiTimezone());
    const updated = await db.updateProject(context, project.id, {
      rsiStatus: 'failed',
      rsiLastError: message,
      rsiNextRunAt: next.toISOString(),
    });
    return {
      project: updated.data || project,
      message,
    };
  }
}

export async function runDueRsiCycles(): Promise<{
  processed: number;
  results: RsiCycleResult[];
}> {
  const db = getDatabaseService();
  const due = (await db.listProjectsDueForRsi()).data || [];
  const runningProjects = (await db.listProjectsWithRsiRunning()).data || [];

  const results: RsiCycleResult[] = [];
  const seen = new Set<string>();

  for (const project of runningProjects) {
    seen.add(project.id);
    const synced = await syncInFlightRsiCycle(project);
    if (synced) results.push(synced);
  }

  for (const project of due) {
    if (seen.has(project.id)) continue;
    results.push(await runRsiCycleForProject(project));
  }

  return { processed: results.length, results };
}

export async function setRecursiveSelfImprovement(
  context: SecurityContext,
  projectId: string,
  enabled: boolean,
  timezone?: string,
): Promise<StudioProjectRecord> {
  const db = getDatabaseService();
  const existing = await db.getProject(context, projectId);
  if (!existing.success || !existing.data) {
    throw new Error(existing.error || 'Project not found');
  }
  const tz = timezone?.trim() || existing.data.rsiTimezone || defaultRsiTimezone();
  const patch: Partial<StudioProjectRecord> = {
    recursiveSelfImprovement: enabled,
    rsiTimezone: tz,
  };
  if (enabled) {
    patch.rsiNextRunAt = computeNextRsiRunAt(new Date(), tz).toISOString();
    if (!existing.data.rsiStatus) patch.rsiStatus = 'idle';
  } else {
    patch.rsiNextRunAt = null;
    if (existing.data.rsiStatus !== 'running') {
      patch.rsiStatus = 'idle';
    }
  }
  const updated = await db.updateProject(context, projectId, patch);
  if (!updated.success || !updated.data) {
    throw new Error(updated.error || 'Failed to update RSI setting');
  }
  return updated.data;
}
