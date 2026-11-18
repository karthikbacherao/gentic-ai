import { NextRequest, NextResponse } from 'next/server';
import {
  getLatestArtifact,
  lockArtifact,
  upsertDraftArtifact,
} from '@/lib/founder-fit/artifacts/store';
import { updateMvpLaunchCursor } from '@/lib/founder-fit/progress';
import { STAGE721_HOMEPAGE_ARTIFACT_KEY } from '@/lib/mvp-launch/artifacts/keys';
import {
  emptyHomepageCopyDraft,
  homepageCopyDraftSchema,
  type HomepageCopyDraft,
} from '@/lib/mvp-launch/artifacts/schemas';
import { prefillHomepageFromIngest } from '@/lib/mvp-launch/homepage/prefill';
import { validateHomepageForLock } from '@/lib/mvp-launch/homepage/validate';
import { loadPhase71Ingest } from '@/lib/mvp-launch/ingest/phase71-ingest';
import {
  prereqJson,
  requireHomepageWritable,
  requireMvpLaunchUnlocked,
} from '@/lib/mvp-launch/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrap(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  fallback: HomepageCopyDraft,
): HomepageCopyDraft {
  if (!artifact) return fallback;
  const payload = artifact.payload as { draft?: HomepageCopyDraft; locked?: HomepageCopyDraft };
  return {
    ...fallback,
    ...(payload.locked || payload.draft || (artifact.payload as HomepageCopyDraft)),
  };
}

export async function GET() {
  const gate = await requireMvpLaunchUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
  });
  if (existing) {
    return NextResponse.json({
      draft: unwrap(existing, emptyHomepageCopyDraft()),
      locked: existing.status === 'locked',
    });
  }

  const ingest = await loadPhase71Ingest(user.tenantId, user.userId);
  const draft = prefillHomepageFromIngest(ingest);
  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp_launch',
    artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    payload: { draft },
  });
  await updateMvpLaunchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'homepage',
    currentScreen: 'process',
  });
  return NextResponse.json({ draft, locked: false, provider: 'stub' });
}

export async function PUT(request: NextRequest) {
  const gate = await requireHomepageWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as {
    draft?: unknown;
    action?: string;
  };

  let draft: HomepageCopyDraft;
  if (body.action === 'prefill') {
    const ingest = await loadPhase71Ingest(user.tenantId, user.userId);
    draft = prefillHomepageFromIngest(ingest);
  } else {
    const parsed = homepageCopyDraftSchema.safeParse(body.draft ?? body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid homepage draft', details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    draft = parsed.data;
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp_launch',
    artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    payload: { draft },
  });
  await updateMvpLaunchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'homepage',
    currentScreen: 'process',
  });
  return NextResponse.json({ draft });
}

export async function POST(request: NextRequest) {
  const gate = await requireHomepageWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrap(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    }),
    emptyHomepageCopyDraft(),
  );
  const parsed = homepageCopyDraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid homepage draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const err = validateHomepageForLock(parsed.data);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const lockedAt = new Date().toISOString();
  const locked: HomepageCopyDraft = {
    ...parsed.data,
    processStep: 'locked',
    approvedAt: lockedAt,
  };

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp_launch',
    artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    payload: { draft: locked, locked },
  });
  await updateMvpLaunchCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'homepage',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked, approvedAt: lockedAt });
}
