import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updatePretotypingCursor } from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import type { Stage61Draft } from '@/lib/pretotyping/artifacts/icp-schemas';
import {
  STAGE61_ARTIFACT_KEY,
  STAGE62_ARTIFACT_KEY,
  STAGE63_COPY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import {
  emptyStage62Draft,
  type Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  allCopyApproved,
  emptyStage63CopyDraft,
  stage63CopyDraftSchema,
  validateStage63CopyForApprove,
  type Stage63CopyDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { loadPhase15Ingest } from '@/lib/pretotyping/ingest/phase5-ingest';
import {
  prereqJson,
  requireStage63Writable,
} from '@/lib/pretotyping/prerequisites';
import { resolvePretotypingProvider } from '@/lib/pretotyping/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapLocked<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): T | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as { locked?: T; draft?: T };
  return payload.locked || payload.draft || (payload as T);
}

function unwrapCopy(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage63CopyDraft {
  if (!artifact) return emptyStage63CopyDraft();
  const payload = artifact.payload as { draft?: Stage63CopyDraft; locked?: Stage63CopyDraft };
  if (payload?.locked) return { ...emptyStage63CopyDraft(), ...payload.locked };
  if (payload?.draft) return { ...emptyStage63CopyDraft(), ...payload.draft };
  return { ...emptyStage63CopyDraft(), ...(payload as Stage63CopyDraft) };
}

export async function GET() {
  const gate = await requireStage63Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const [ingest, stage61Art, stage62Art] = await Promise.all([
    loadPhase15Ingest(user.tenantId, user.userId),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE61_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE62_ARTIFACT_KEY,
    }),
  ]);

  const stage61 = unwrapLocked<Stage61Draft>(stage61Art);
  const stage62 = unwrapLocked<Stage62Draft>(stage62Art) || emptyStage62Draft();
  if (!stage61?.formatB?.length || !stage62.experiments.length) {
    return NextResponse.json({ error: 'Stages 6.1 and 6.2 must be locked first' }, { status: 403 });
  }

  const provider = resolvePretotypingProvider();
  const result = await provider.generateLandingCopy({ ingest, stage61, stage62 });
  const draft: Stage63CopyDraft = {
    ...emptyStage63CopyDraft(),
    processStep: 'copy',
    pages: result.data,
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    payload: { draft },
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'painted_door',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, provider: result.provider });
}

export async function PUT(request: NextRequest) {
  const gate = await requireStage63Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const parsed = stage63CopyDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid Stage 6.3 copy draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'painted_door',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft: parsed.data });
}

/** Approve copy (required before build). Keeps draft writable for measure follow-ups. */
export async function POST(request: NextRequest) {
  const gate = await requireStage63Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrapCopy(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    }),
  );
  const parsed = stage63CopyDraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid Stage 6.3 copy draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const err = validateStage63CopyForApprove(parsed.data);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const approvedPages = parsed.data.pages.map((p) => ({ ...p, approved: true }));
  const draft: Stage63CopyDraft = {
    ...parsed.data,
    pages: approvedPages,
    processStep: 'build_publish',
  };

  if (!allCopyApproved(draft)) {
    return NextResponse.json({ error: 'All pages must be approved' }, { status: 400 });
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    payload: { draft, copyApprovedAt: new Date().toISOString() },
  });

  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'pretotyping.copy.approved_exp_ids',
    namespace: 'pretotyping',
    value: draft.pages.map((p) => p.expId),
    status: 'committed',
    sourceArtifactKey: STAGE63_COPY_ARTIFACT_KEY,
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'painted_door',
    currentScreen: 'process',
  });

  return NextResponse.json({ approved: true, draft });
}
