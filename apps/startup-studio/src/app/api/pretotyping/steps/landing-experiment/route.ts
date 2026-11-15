import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updatePretotypingCursor } from '@/lib/founder-fit/progress';
import { upsertFact } from '@/lib/workspace-memory/facts';
import type { Stage61Draft } from '@/lib/pretotyping/artifacts/icp-schemas';
import {
  STAGE61_ARTIFACT_KEY,
  STAGE62_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import {
  emptyStage62Draft,
  stage62DraftSchema,
  validateStage62ForLock,
  type Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import { loadPhase15Ingest } from '@/lib/pretotyping/ingest/phase5-ingest';
import {
  prereqJson,
  requireStage62Writable,
} from '@/lib/pretotyping/prerequisites';
import { resolvePretotypingProvider } from '@/lib/pretotyping/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrap61(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage61Draft | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as { locked?: Stage61Draft; draft?: Stage61Draft };
  return payload.locked || payload.draft || (payload as Stage61Draft);
}

function unwrap62(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): Stage62Draft {
  if (!artifact) return emptyStage62Draft();
  const payload = artifact.payload as { draft?: Stage62Draft; locked?: Stage62Draft };
  if (payload?.locked) return { ...emptyStage62Draft(), ...payload.locked };
  if (payload?.draft) return { ...emptyStage62Draft(), ...payload.draft };
  return { ...emptyStage62Draft(), ...(payload as Stage62Draft) };
}

export async function GET() {
  const gate = await requireStage62Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const ingest = await loadPhase15Ingest(user.tenantId, user.userId);
  const stage61Art = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE61_ARTIFACT_KEY,
  });
  const stage61 = unwrap61(stage61Art);
  if (!stage61?.formatB?.length) {
    return NextResponse.json({ error: 'Stage 6.1 must be locked first' }, { status: 403 });
  }

  const provider = resolvePretotypingProvider();
  const result = await provider.generateExperimentPlaybook({ ingest, stage61 });
  const draft: Stage62Draft = {
    ...emptyStage62Draft(),
    experiments: result.data,
    isolationMode: 'dedicated_routes',
    powerNotes: `K=${stage61.formatB.length} arms. Target ≥123 unique visitors per arm (min 93). Do not over-split beyond 3.`,
  };

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE62_ARTIFACT_KEY,
    payload: { draft },
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'landing_experiment',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft, provider: result.provider });
}

export async function PUT(request: NextRequest) {
  const gate = await requireStage62Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const parsed = stage62DraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid Stage 6.2 draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE62_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'landing_experiment',
    currentScreen: 'process',
  });

  return NextResponse.json({ draft: parsed.data });
}

export async function POST(request: NextRequest) {
  const gate = await requireStage62Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const stage61 = unwrap61(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE61_ARTIFACT_KEY,
    }),
  );
  if (!stage61) {
    return NextResponse.json({ error: 'Stage 6.1 must be locked first' }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = unwrap62(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE62_ARTIFACT_KEY,
    }),
  );
  const parsed = stage62DraftSchema.safeParse(body.draft ?? existing);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid Stage 6.2 draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const expectedIds = stage61.formatB.map((r) => r.icpId);
  const err = validateStage62ForLock(parsed.data, expectedIds);
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  const lockedAt = new Date().toISOString();
  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE62_ARTIFACT_KEY,
    payload: { locked: { ...parsed.data, lockedAt }, draft: parsed.data },
  });

  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'pretotyping.experiment.ids',
    namespace: 'pretotyping',
    value: parsed.data.experiments.map((e) => e.experimentId),
    status: 'committed',
    sourceArtifactKey: STAGE62_ARTIFACT_KEY,
  });
  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'pretotyping.isolation_mode',
    namespace: 'pretotyping',
    value: parsed.data.isolationMode,
    status: 'committed',
    sourceArtifactKey: STAGE62_ARTIFACT_KEY,
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'landing_experiment',
    currentScreen: 'report',
  });

  // Explicit: 6.2 lock does not unlock MVP / IDE
  return NextResponse.json({
    locked: true,
    draft: parsed.data,
    mvpUnlocked: false,
    ideUnlocked: false,
  });
}
