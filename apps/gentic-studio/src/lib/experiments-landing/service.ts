import { randomUUID } from 'crypto';
import { launchCloudAgent } from '@/lib/cursor/client';
import { scaffoldGithubRepoFromFiles } from '@/lib/github/scaffold';
import { isExperimentLandingDryRun, shouldLaunchLiveCloudAgent } from './auth';
import { buildExperimentLandingPrompt } from './prompt-pack';
import { triggerExperimentLandingPublish } from './publish';
import {
  materializeMvpAppTemplate,
  summarizeScaffold,
} from './scaffold-from-template';
import { getLandingById, getLandingIdBySlug, saveLanding, toPublicResource, updateLanding } from './store';
import type { CreateExperimentLandingInput } from './schemas';
import type {
  CreateExperimentLandingRequest,
  ExperimentLandingResource,
  StoredExperimentLanding,
} from './types';

function armSummary(brief: CreateExperimentLandingRequest) {
  return brief.arms.map((arm) => ({
    expId: arm.expId,
    path: arm.path,
    utmCampaign: arm.utmCampaign,
  }));
}

export async function createExperimentLanding(
  body: CreateExperimentLandingInput,
): Promise<{ ok: true; landing: ExperimentLandingResource } | { ok: false; status: number; error: string }> {
  const existingId = await getLandingIdBySlug(body.slug);
  const existing = existingId ? await getLandingById(existingId) : undefined;
  // Always re-materialize + commit template files. Skipping left Vercel building stale
  // scaffolds (flat brief.json / old layout) after template fixes.

  const now = new Date().toISOString();
  const id = existingId || randomUUID();
  const brief = body as CreateExperimentLandingRequest;
  const dryRun = isExperimentLandingDryRun();

  const record: StoredExperimentLanding = {
    id,
    status: 'scaffolding',
    slug: brief.slug,
    title: brief.title,
    tenantId: brief.tenantId,
    founderUserId: brief.founderUserId,
    brief,
    arms: armSummary(brief),
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    repoUrl: existing?.repoUrl,
    appUrl: existing?.appUrl,
    vercelProjectId: existing?.vercelProjectId,
  };

  // Persist before GitHub so build/publish on another instance can find this id.
  await saveLanding(record);

  let files: Array<{ path: string; content: string }> = [];
  try {
    const materialized = await materializeMvpAppTemplate({ brief });
    files = materialized.files;
    const summary = summarizeScaffold(files);
    record.scaffoldSummary = { ...summary, templateRoot: materialized.templateRoot };
    await saveLanding(record);
  } catch (error) {
    if (!dryRun) {
      record.status = 'error';
      record.errorMessage = error instanceof Error ? error.message : 'Scaffold materialize failed';
      await saveLanding(record);
      return {
        ok: false,
        status: 500,
        error: record.errorMessage,
      };
    }
    record.scaffoldSummary = {
      fileCount: 0,
      hasBrief: false,
      hasArmRoute: false,
      templateRoot: 'packages/mvp-app-template',
    };
  }

  try {
    const github = await scaffoldGithubRepoFromFiles(
      {
        slug: brief.slug,
        title: brief.title,
        files:
          files.length > 0
            ? files
            : [{ path: 'README.md', content: `# ${brief.title}\n\nExperiment landing placeholder.\n` }],
        commitMessage: `studio: scaffold experiment landing ${brief.slug}`,
      },
      { dryRun },
    );
    record.repoUrl = github.url;
    record.status = 'created';
    record.errorMessage = undefined;
  } catch (error) {
    record.status = 'error';
    record.errorMessage = error instanceof Error ? error.message : 'GitHub scaffold failed';
    await saveLanding(record);
    return { ok: false, status: 500, error: record.errorMessage };
  }

  await saveLanding(record);
  return { ok: true, landing: toPublicResource(record) };
}

export async function buildExperimentLanding(
  id: string,
): Promise<{ ok: true; landing: ExperimentLandingResource } | { ok: false; status: number; error: string }> {
  const existing = await getLandingById(id);
  if (!existing) return { ok: false, status: 404, error: 'Landing not found' };
  if (!existing.repoUrl) {
    return { ok: false, status: 409, error: 'Repo missing — create landing first' };
  }

  const prompt = buildExperimentLandingPrompt({ brief: existing.brief });
  const dryRun = isExperimentLandingDryRun() || !shouldLaunchLiveCloudAgent();

  await updateLanding(id, {
    status: 'building',
    buildComplete: false,
    errorMessage: undefined,
    lastPromptPreview: prompt.slice(0, 500),
  });

  // Painted-door template already embeds brief.json — do not block publish on full agent runtime.
  const agentWaitMs = Number(process.env.STUDIO_EXPERIMENT_LANDING_AGENT_WAIT_MS || 8_000);
  const result = await launchCloudAgent(
    {
      repoUrl: existing.repoUrl,
      prompt,
      env: {
        EVENT_INGEST_URL: existing.brief.eventIngestUrl,
        EXPERIMENT_INGEST_TOKEN: existing.brief.ingestToken,
      },
      stage: 'experiment_landing',
    },
    {
      dryRun,
      waitTimeoutMs: Number.isFinite(agentWaitMs) && agentWaitMs > 0 ? agentWaitMs : 8_000,
      onStarted: async ({ agentId, runId }) => {
        await updateLanding(id, { agentId, runId });
      },
    },
  );

  if (result.status === 'error') {
    await updateLanding(id, {
      status: 'error',
      agentId: result.agentId,
      runId: result.runId,
      buildComplete: false,
      errorMessage: result.error || 'Cloud Agent failed',
    });
    return { ok: false, status: 500, error: result.error || 'Cloud Agent failed' };
  }

  // finished / dry-run / scaffold already has brief → publishable; agent may keep running in background
  const buildComplete =
    result.status === 'finished' ||
    result.dryRun ||
    Boolean(existing.scaffoldSummary?.hasBrief) ||
    result.status === 'running';
  const record = await updateLanding(id, {
    status: 'building',
    agentId: result.agentId,
    runId: result.runId,
    buildComplete,
    errorMessage: undefined,
  });

  return { ok: true, landing: toPublicResource(record!) };
}

export async function publishExperimentLanding(
  id: string,
): Promise<{ ok: true; landing: ExperimentLandingResource } | { ok: false; status: number; error: string }> {
  const existing = await getLandingById(id);
  if (!existing) return { ok: false, status: 404, error: 'Landing not found' };

  if (!existing.buildComplete) {
    return { ok: false, status: 409, error: 'Build not complete. POST .../build first.' };
  }

  await updateLanding(id, { status: 'publishing' });
  const dryRun = isExperimentLandingDryRun();

  try {
    const published = await triggerExperimentLandingPublish({
      slug: existing.slug,
      githubRepo: existing.repoUrl
        ? existing.repoUrl.replace(/^https?:\/\/github\.com\//, '')
        : null,
      githubUrl: existing.repoUrl || null,
      eventIngestUrl: existing.brief.eventIngestUrl,
      ingestToken: existing.brief.ingestToken,
      dryRun,
    });

    const record = await updateLanding(id, {
      status: 'ready',
      appUrl:
        published.appUrl ||
        published.deploymentUrl ||
        `https://${existing.slug}.experiment.localhost`,
      vercelProjectId: published.projectId || (dryRun ? 'dry-vercel' : undefined),
      errorMessage: undefined,
    });

    return { ok: true, landing: toPublicResource(record!) };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Publish failed';
    await updateLanding(id, { status: 'error', errorMessage: message });
    return { ok: false, status: 500, error: message };
  }
}

export async function getExperimentLanding(
  id: string,
): Promise<{ ok: true; landing: ExperimentLandingResource } | { ok: false; status: number; error: string }> {
  const existing = await getLandingById(id);
  if (!existing) return { ok: false, status: 404, error: 'Landing not found' };
  return { ok: true, landing: toPublicResource(existing) };
}
