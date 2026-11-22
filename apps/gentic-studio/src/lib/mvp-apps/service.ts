import { randomUUID } from 'crypto';
import { slugifyTitle, slugToPgSchema } from '@/lib/constants';
import { getDatabaseService } from '@/lib/db';
import type { SecurityContext } from '@/lib/db/types';
import { advancePipeline } from '@/lib/pipeline/orchestrator';
import { isMvpAppDryRun } from './auth';
import {
  dryRunStageFromElapsed,
  mapFounderProgress,
} from './founder-progress';
import type { CreateMvpAppInput } from './schemas';
import {
  getMvpAppById,
  getMvpAppByLaunchKey,
  saveMvpApp,
  updateMvpApp,
} from './store';
import type { MvpAppPublicResource, StoredMvpApp } from './types';

const MVP_APP_SNAPSHOT_PATH = 'docs/product/launchos-mvp-app.json';

function contextFromBrief(brief: CreateMvpAppInput): SecurityContext {
  return {
    tenantId: brief.tenantId?.trim() || 'launchos-mvp',
    userId: brief.founderUserId?.trim() || brief.launchOsProjectId,
    role: 'service',
  };
}

function toPublic(record: StoredMvpApp): MvpAppPublicResource {
  let stage = record.stage;
  let appUrl = record.appUrl;
  if (record.dryRun && !appUrl) {
    const sim = dryRunStageFromElapsed(record.startedAt);
    stage = sim.stage;
    if (sim.stage === 'ready') {
      appUrl = `https://example.com/dry-run/${record.slug}`;
    }
  }

  const founderProgress = mapFounderProgress({
    stage,
    appUrl,
    status: record.status,
  });

  return {
    id: record.id,
    studioProjectId: record.studioProjectId,
    slug: record.slug,
    title: record.title,
    pgSchema: record.pgSchema,
    stage,
    status: record.status,
    dryRun: record.dryRun,
    appUrl,
    githubUrl: record.githubUrl,
    founderProgress,
    technical: {
      agentId: record.agentId,
      lastMessage: record.errorMessage || (record.dryRun ? 'Dry-run MVP app' : undefined),
    },
  };
}


async function persistMvpAppSnapshot(
  context: SecurityContext,
  record: StoredMvpApp,
): Promise<void> {
  if (!record.studioProjectId || record.dryRun) return;
  const db = getDatabaseService();
  await db.upsertArtifact(context, record.studioProjectId, {
    kind: 'design_doc',
    path: MVP_APP_SNAPSHOT_PATH,
    content: JSON.stringify(record),
  });
}

async function recoverMvpAppFromProject(id: string): Promise<StoredMvpApp | undefined> {
  // Live apps use studio project id as the public MVP app id.
  try {
    const { getPrisma } = await import('@/lib/db/prisma-service');
    const row = await getPrisma().studioProject.findUnique({ where: { id } });
    if (!row) return undefined;
    const context: SecurityContext = {
      tenantId: row.tenantId,
      userId: row.userId,
      role: 'service',
    };
    const db = getDatabaseService();
    const arts = await db.listArtifacts(context, id);
    const snapshot = arts.success
      ? arts.data?.find((a) => a.path === MVP_APP_SNAPSHOT_PATH)
      : undefined;
    if (snapshot?.content) {
      const parsed = JSON.parse(snapshot.content) as StoredMvpApp;
      if (parsed?.id && parsed?.brief) {
        return saveMvpApp(parsed);
      }
    }
    const metaArt = arts.success
      ? arts.data?.find((a) => a.path === 'docs/product/launchos-mvp-meta.json')
      : undefined;
    const meta = metaArt?.content ? (JSON.parse(metaArt.content) as {
      launchOsProjectId?: string;
      briefHash?: string;
    }) : {};
    const homepageArt = arts.success
      ? arts.data?.find((a) => a.path === 'docs/product/homepage-copy.json')
      : undefined;
    const homepagePayload = homepageArt?.content
      ? (JSON.parse(homepageArt.content) as { homepage?: CreateMvpAppInput['homepage']; features?: CreateMvpAppInput['features']; journeys?: CreateMvpAppInput['journeys']; nfrNotes?: string; measurement?: CreateMvpAppInput['measurement'] })
      : {};
    const prdArt = arts.success
      ? arts.data?.find((a) => a.path === 'docs/product/PRD.md')
      : undefined;
    const brief: CreateMvpAppInput = {
      launchOsProjectId: meta.launchOsProjectId || `${row.tenantId}:${row.userId}`,
      briefHash: meta.briefHash || id.slice(0, 32),
      title: row.title,
      pitch: row.pitch,
      tier: (row.tier as CreateMvpAppInput['tier']) || 'mvp',
      skipQuestionnaire: true,
      tenantId: row.tenantId,
      founderUserId: row.userId,
      prdMarkdown: prdArt?.content || `# ${row.title}`,
      homepage: homepagePayload.homepage || { sections: [] },
      features: homepagePayload.features || [],
      journeys: homepagePayload.journeys || [],
      nfrNotes: homepagePayload.nfrNotes,
      measurement: homepagePayload.measurement || {
        ingestUrl: '',
        ingestToken: '',
        events: ['mvp_page_view', 'mvp_signup', 'mvp_login'],
      },
    };
    const now = new Date().toISOString();
    const record: StoredMvpApp = {
      id,
      studioProjectId: id,
      launchOsProjectId: brief.launchOsProjectId,
      briefHash: brief.briefHash,
      slug: row.slug,
      title: row.title,
      pgSchema: row.pgSchema,
      stage: row.stage as StoredMvpApp['stage'],
      status: row.status,
      dryRun: false,
      appUrl: row.vercelAppUrl || undefined,
      githubUrl: row.githubUrl || undefined,
      brief,
      createdAt: row.createdAt.toISOString?.() || now,
      startedAt: row.createdAt.toISOString?.() || now,
      updatedAt: now,
    };
    return saveMvpApp(record);
  } catch {
    return undefined;
  }
}

async function resolveMvpAppRecord(id: string): Promise<StoredMvpApp | undefined> {
  return getMvpAppById(id) || (await recoverMvpAppFromProject(id));
}

async function seedLaunchOsArtifacts(
  context: SecurityContext,
  projectId: string,
  brief: CreateMvpAppInput,
): Promise<void> {
  const db = getDatabaseService();
  await db.upsertArtifact(context, projectId, {
    kind: 'prd',
    path: 'docs/product/PRD.md',
    content: brief.prdMarkdown,
  });
  const homepageCopyJson = JSON.stringify(
    {
      source: 'launchos_mvp',
      skipQuestionnaire: true,
      productName: brief.title,
      releaseName: brief.title,
      homepage: brief.homepage,
      features: brief.features,
      journeys: brief.journeys,
      nfrNotes: brief.nfrNotes,
      measurement: brief.measurement,
    },
    null,
    2,
  );
  // docs/ = agent source of truth; public/ = always present on Vercel (file tracing).
  await db.upsertArtifact(context, projectId, {
    kind: 'design_doc',
    path: 'docs/product/homepage-copy.json',
    content: homepageCopyJson,
  });
  await db.upsertArtifact(context, projectId, {
    kind: 'design_doc',
    path: 'public/homepage-copy.json',
    content: homepageCopyJson,
  });
  await db.upsertArtifact(context, projectId, {
    kind: 'design_doc',
    path: 'docs/product/launchos-mvp-meta.json',
    content: JSON.stringify(
      {
        source: 'launchos_mvp',
        launchOsProjectId: brief.launchOsProjectId,
        briefHash: brief.briefHash,
        skipQuestionnaire: true,
      },
      null,
      2,
    ),
  });
}

export async function createMvpApp(
  brief: CreateMvpAppInput,
): Promise<
  { ok: true; app: MvpAppPublicResource } | { ok: false; status: number; error: string }
> {
  const existing = getMvpAppByLaunchKey(brief.launchOsProjectId, brief.briefHash);
  if (existing) {
    // Heal legacy app_* schemas so platform provision (tenantId===slug) can succeed.
    const expectedSchema = slugToPgSchema(
      existing.slug || slugifyTitle(brief.slugHint || brief.title),
    );
    if (
      !existing.dryRun &&
      existing.studioProjectId &&
      existing.pgSchema !== expectedSchema
    ) {
      const context = contextFromBrief(brief);
      const db = getDatabaseService();
      await db.updateProject(context, existing.studioProjectId, {
        pgSchema: expectedSchema,
      });
      const healed = updateMvpApp(existing.id, { pgSchema: expectedSchema }) || {
        ...existing,
        pgSchema: expectedSchema,
      };
      saveMvpApp(healed);
      try {
        await persistMvpAppSnapshot(context, healed);
      } catch {
        /* non-fatal */
      }
      return { ok: true, app: toPublic(healed) };
    }
    return { ok: true, app: toPublic(existing) };
  }

  const dryRun = isMvpAppDryRun();
  const now = new Date().toISOString();
  // Always slugify (slugHint may be a human title like "MVP v1.0") and pin a
  // briefHash suffix so retries stay stable without colliding across briefs.
  const slugBase = slugifyTitle(brief.slugHint || brief.title);
  const hashSuffix = (brief.briefHash || randomUUID()).replace(/[^a-z0-9]/gi, '').slice(0, 8);
  const slug = `${slugBase}-${hashSuffix}`.replace(/-+/g, '-').slice(0, 48);
  const id = randomUUID();
  // Platform requires pgSchema === slug with hyphens→underscores (no app_ prefix).
  const pgSchema = slugToPgSchema(slug);

  const record: StoredMvpApp = {
    id,
    launchOsProjectId: brief.launchOsProjectId,
    briefHash: brief.briefHash,
    slug,
    title: brief.title,
    pgSchema,
    stage: 'intake',
    status: 'created',
    dryRun,
    brief,
    createdAt: now,
    startedAt: now,
    updatedAt: now,
  };

  if (dryRun) {
    record.stage = 'scaffold';
    record.status = 'running';
    record.studioProjectId = `dry_${id}`;
    saveMvpApp(record);
    return { ok: true, app: toPublic(record) };
  }

  const context = contextFromBrief(brief);
  const db = getDatabaseService();
  const created = await db.createProject(context, {
    title: brief.title,
    pitch: brief.pitch,
    tier: brief.tier,
    slug,
    pgSchema,
  });
  let project = created.success ? created.data : undefined;

  // Studio memory wipe + LaunchOS restart often retries the same brief — reuse.
  if (!project && /already exists/i.test(created.error || '')) {
    const existing = await db.getProjectBySlug(context, slug);
    if (existing.success && existing.data) {
      project = existing.data;
    }
  }
  if (!project) {
    return {
      ok: false,
      status: /already exists/i.test(created.error || '') ? 409 : 502,
      error: created.error || 'Failed to create Studio project',
    };
  }

  try {
    await seedLaunchOsArtifacts(context, project.id, brief);
  } catch (error) {
    return {
      ok: false,
      status: 500,
      error: error instanceof Error ? error.message : 'Failed to seed LaunchOS artifacts',
    };
  }

  // Use durable Studio project id as the public MVP app id so GET survives
  // route recompiles / process restarts (recoverable from DB + snapshot artifact).
  record.id = project.id;
  record.studioProjectId = project.id;
  record.slug = project.slug;
  record.pgSchema = project.pgSchema;
  record.stage = project.stage;
  record.status = project.status;
  record.githubUrl = project.githubUrl || undefined;
  saveMvpApp(record);
  try {
    await persistMvpAppSnapshot(context, record);
  } catch {
    // Non-fatal — in-memory + project row still usable.
  }
  return { ok: true, app: toPublic(record) };
}

export async function getMvpApp(
  id: string,
): Promise<
  { ok: true; app: MvpAppPublicResource } | { ok: false; status: number; error: string }
> {
  const record = await resolveMvpAppRecord(id);
  if (!record) return { ok: false, status: 404, error: 'MVP app not found' };

  if (!record.dryRun && record.studioProjectId) {
    const context = contextFromBrief(record.brief);
    const db = getDatabaseService();
    const project = await db.getProject(context, record.studioProjectId);
    if (project.success && project.data) {
      const updated = updateMvpApp(id, {
        stage: project.data.stage,
        status: project.data.status,
        githubUrl: project.data.githubUrl || undefined,
        appUrl: project.data.vercelAppUrl || undefined,
      });
      return { ok: true, app: toPublic(updated || record) };
    }
  }

  // Persist dry-run ready URL when simulation completes.
  if (record.dryRun) {
    const sim = dryRunStageFromElapsed(record.startedAt);
    if (sim.stage === 'ready' && !record.appUrl) {
      const updated = updateMvpApp(id, {
        stage: 'ready',
        status: 'ready',
        appUrl: `https://example.com/dry-run/${record.slug}`,
      });
      return { ok: true, app: toPublic(updated || record) };
    }
  }

  return { ok: true, app: toPublic(record) };
}

export async function advanceMvpApp(
  id: string,
  opts?: { until?: 'implement' | 'publish' },
): Promise<
  { ok: true; app: MvpAppPublicResource; message: string } | { ok: false; status: number; error: string }
> {
  const record = await resolveMvpAppRecord(id);
  if (!record) return { ok: false, status: 404, error: 'MVP app not found' };
  const until = opts?.until || 'implement';

  if (record.dryRun) {
    const sim = dryRunStageFromElapsed(record.startedAt);
    const appUrl =
      sim.stage === 'ready' ? `https://example.com/dry-run/${record.slug}` : record.appUrl;
    const updated = updateMvpApp(id, {
      stage: sim.stage,
      status: sim.stage === 'ready' ? 'ready' : 'running',
      appUrl,
    });
    return {
      ok: true,
      app: toPublic(updated || record),
      message: `Dry-run advanced to ${sim.stage}`,
    };
  }

  if (!record.studioProjectId) {
    return { ok: false, status: 409, error: 'Studio project missing' };
  }

  const context = contextFromBrief(record.brief);
  let message = '';
  try {
    // Advance a few steps per call; LaunchOS can poll/re-call.
    for (let i = 0; i < 4; i += 1) {
      const result = await advancePipeline(context, record.studioProjectId);
      message = result.message;
      updateMvpApp(id, {
        stage: result.project.stage,
        status: result.project.status,
        githubUrl: result.project.githubUrl || undefined,
        appUrl: result.project.vercelAppUrl || undefined,
      });
      if (until === 'implement' && result.project.stage === 'publish') break;
      if (until === 'publish' && result.project.vercelAppUrl) break;
      if (result.project.status === 'awaiting_publish' && until === 'implement') break;
    }
  } catch (error) {
    const err = error instanceof Error ? error.message : 'Advance failed';
    updateMvpApp(id, { status: 'error', errorMessage: err });
    // Keep Studio project out of perpetual status=running when LaunchOS advance fails.
    try {
      await getDatabaseService().updateProject(context, record.studioProjectId, {
        status: 'failed',
      });
    } catch {
      /* non-fatal — in-memory MVP app already marked error */
    }
    return { ok: false, status: 502, error: err };
  }

  const latest = getMvpAppById(id) || record;
  return { ok: true, app: toPublic(latest), message };
}

export async function publishMvpApp(
  id: string,
): Promise<
  { ok: true; app: MvpAppPublicResource; message: string } | { ok: false; status: number; error: string }
> {
  const record = await resolveMvpAppRecord(id);
  if (!record) return { ok: false, status: 404, error: 'MVP app not found' };

  if (record.dryRun) {
    const appUrl = `https://example.com/dry-run/${record.slug}`;
    const updated = updateMvpApp(id, {
      stage: 'ready',
      status: 'ready',
      appUrl,
    });
    return {
      ok: true,
      app: toPublic(updated || record),
      message: 'Dry-run publish complete',
    };
  }

  return advanceMvpApp(id, { until: 'publish' });
}
