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
  if (getLandingIdBySlug(body.slug)) {
    return { ok: false, status: 409, error: `Slug already exists: ${body.slug}` };
  }

  const now = new Date().toISOString();
  const id = randomUUID();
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
    createdAt: now,
    updatedAt: now,
  };

  let files: Array<{ path: string; content: string }> = [];
  try {
    const materialized = await materializeMvpAppTemplate({ brief });
    files = materialized.files;
    const summary = summarizeScaffold(files);
    record.scaffoldSummary = { ...summary, templateRoot: materialized.templateRoot };
  } catch (error) {
    if (!dryRun) {
      return {
        ok: false,
        status: 500,
        error: error instanceof Error ? error.message : 'Scaffold materialize failed',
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
  } catch (error) {
    record.status = 'error';
    record.errorMessage = error instanceof Error ? error.message : 'GitHub scaffold failed';
    saveLanding(record);
    return { ok: false, status: 500, error: record.errorMessage };
  }

  saveLanding(record);
  return { ok: true, landing: toPublicResource(record) };
}

export async function buildExperimentLanding(
  id: string,
): Promise<{ ok: true; landing: ExperimentLandingResource } | { ok: false; status: number; error: string }> {
  const existing = getLandingById(id);
  if (!existing) return { ok: false, status: 404, error: 'Landing not found' };
  if (!existing.repoUrl) {
    return { ok: false, status: 409, error: 'Repo missing — create landing first' };
  }

  const prompt = buildExperimentLandingPrompt({ brief: existing.brief });
  const dryRun = isExperimentLandingDryRun() || !shouldLaunchLiveCloudAgent();

  updateLanding(id, {
    status: 'building',
    buildComplete: false,
    errorMessage: undefined,
    lastPromptPreview: prompt.slice(0, 500),
  });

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
      onStarted: async ({ agentId, runId }) => {
        updateLanding(id, { agentId, runId });
      },
    },
  );

  if (result.status === 'error') {
    updateLanding(id, {
      status: 'error',
      agentId: result.agentId,
      runId: result.runId,
      buildComplete: false,
      errorMessage: result.error || 'Cloud Agent failed',
    });
    return { ok: false, status: 500, error: result.error || 'Cloud Agent failed' };
  }

  // finished or still running — allow publish only when finished/dry-run
  const buildComplete = result.status === 'finished' || result.dryRun;
  const record = updateLanding(id, {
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
  const existing = getLandingById(id);
  if (!existing) return { ok: false, status: 404, error: 'Landing not found' };

  if (!existing.buildComplete) {
    return { ok: false, status: 409, error: 'Build not complete. POST .../build first.' };
  }

  updateLanding(id, { status: 'publishing' });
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

    const record = updateLanding(id, {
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
    updateLanding(id, { status: 'error', errorMessage: message });
    return { ok: false, status: 500, error: message };
  }
}

export function getExperimentLanding(
  id: string,
): { ok: true; landing: ExperimentLandingResource } | { ok: false; status: number; error: string } {
  const existing = getLandingById(id);
  if (!existing) return { ok: false, status: 404, error: 'Landing not found' };
  return { ok: true, landing: toPublicResource(existing) };
}
