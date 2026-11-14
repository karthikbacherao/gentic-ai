import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
  prereqJson,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { PHASE4_MASTER_ARTIFACT_KEY } from '@/lib/problem-validation/artifacts/keys';
import {
  CANVAS_ARTIFACT_KEY,
  FORMULATION_ARTIFACT_KEY,
  PHASE5_MASTER_ARTIFACT_KEY,
} from '@/lib/hypothesis/artifacts/keys';

export { prereqJson };

export async function requireHypothesisUnlocked() {
  const session = await requireSessionUser();
  if (!session.ok) return session;

  const progress = await getFounderStageProgress(session.user.tenantId, session.user.userId);
  const stage = progress.find((row) => row.stageId === 'hypothesis');
  if (!stage || stage.status === 'locked') {
    return {
      ok: false as const,
      failure: {
        status: 403 as const,
        error: 'Hypothesis is locked until Phase 4 Problem Validation completes',
      },
    };
  }

  const phase4 = await getLatestArtifact({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
  });
  if (phase4?.status !== 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 4 master must be locked first' },
    };
  }

  return session;
}

export async function requireFormulationWritable() {
  const gate = await requireHypothesisUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: FORMULATION_ARTIFACT_KEY,
    lockedMessage: 'Hypothesis formulation is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireCanvasWritable() {
  const gate = await requireHypothesisUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [FORMULATION_ARTIFACT_KEY],
    missingMessage: 'Hypothesis formulation must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: CANVAS_ARTIFACT_KEY,
    lockedMessage: 'Lean Canvas / business model is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireRatWritable() {
  const gate = await requireHypothesisUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [FORMULATION_ARTIFACT_KEY, CANVAS_ARTIFACT_KEY],
    missingMessage: 'Formulation and business model must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Phase 5 master is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}
