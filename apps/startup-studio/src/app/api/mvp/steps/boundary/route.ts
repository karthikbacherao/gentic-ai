import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateMvpCursor } from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import {
  emptyStage711Draft,
  stage711BoundaryDraftSchema,
  validateStage711ForLock,
  type Stage711BoundaryDraft,
} from '@/lib/mvp/artifacts/schemas';
import { STAGE711_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';
import { loadPhase67Ingest } from '@/lib/mvp/ingest/phase6-ingest';
import { isScopingPathwayId } from '@/lib/mvp/pathways/types';
import { prereqJson, requireStage711Writable } from '@/lib/mvp/prerequisites';
import { resolveMvpProvider } from '@/lib/mvp/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapDraft(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage711BoundaryDraft {
  if (!artifact) return emptyStage711Draft();
  const payload = artifact.payload as {
    draft?: Stage711BoundaryDraft;
    locked?: Stage711BoundaryDraft;
  };
  if (payload?.locked) return { ...emptyStage711Draft(), ...payload.locked };
  if (payload?.draft) return { ...emptyStage711Draft(), ...payload.draft };
  return { ...emptyStage711Draft(), ...(payload as Stage711BoundaryDraft) };
}

export async function GET(request: NextRequest) {
  const gate = await requireStage711Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const ingest = await loadPhase67Ingest(user.tenantId, user.userId);
  if (!ingest.phase6Locked) {
    return NextResponse.json({ error: 'Phase 6 must be locked' }, { status: 403 });
  }

  const pathwayParam = request.nextUrl.searchParams.get('pathway');
  const pathwayId = isScopingPathwayId(pathwayParam) ? pathwayParam : undefined;
  const provider = resolveMvpProvider();
  const result = await provider.generateBoundary({ ingest, pathwayId });
  const draft: Stage711BoundaryDraft = {
    ...result.data,
    crHighPassWarn: !ingest.hasCrHighPass,
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE711_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'boundary',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, provider: result.provider, ingestWarn: draft.crHighPassWarn });
}

export async function PUT(request: NextRequest) {
  const gate = await requireStage711Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const parsed = stage711BoundaryDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid boundary draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const draft = parsed.data as Stage711BoundaryDraft;

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE711_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'boundary',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft });
}

export async function POST(request: NextRequest) {
  const gate = await requireStage711Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrapDraft(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE711_ARTIFACT_KEY,
    }),
  );
  const parsed = stage711BoundaryDraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid boundary draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const draftParsed = parsed.data as Stage711BoundaryDraft;
  const err = validateStage711ForLock(draftParsed);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const lockedAt = new Date().toISOString();
  const toLock = { ...draftParsed, processStep: 'confirm_budget' as const };

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'mvp',
    artifactKey: STAGE711_ARTIFACT_KEY,
    payload: { locked: { ...toLock, lockedAt }, draft: toLock },
  });

  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'mvp.pathway_id',
    namespace: 'mvp',
    value: toLock.pathwayId,
    status: 'committed',
    sourceArtifactKey: STAGE711_ARTIFACT_KEY,
  });
  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'mvp.build_cap_days',
    namespace: 'mvp',
    value: toLock.buildCapDays,
    status: 'committed',
    sourceArtifactKey: STAGE711_ARTIFACT_KEY,
  });

  await updateMvpCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'boundary',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked: toLock, lockedAt });
}
