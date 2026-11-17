import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
  prereqJson,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { PHASE6_MASTER_ARTIFACT_KEY } from '@/lib/pretotyping/artifacts/keys';
import {
  PHASE71_MASTER_ARTIFACT_KEY,
  STAGE711_ARTIFACT_KEY,
  STAGE712_ARTIFACT_KEY,
  STAGE713_ARTIFACT_KEY,
} from '@/lib/mvp/artifacts/keys';

export { prereqJson };

export async function requireMvpUnlocked() {
  const session = await requireSessionUser();
  if (!session.ok) return session;

  const progress = await getFounderStageProgress(session.user.tenantId, session.user.userId);
  const stage = progress.find((row) => row.stageId === 'mvp');
  if (!stage || stage.status === 'locked') {
    return {
      ok: false as const,
      failure: {
        status: 403 as const,
        error: 'MVP Scoping is locked until Phase 6 Pretotyping completes',
      },
    };
  }

  const phase6 = await getLatestArtifact({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE6_MASTER_ARTIFACT_KEY,
  });
  if (phase6?.status !== 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 6 master must be locked first' },
    };
  }

  return session;
}

export async function requireStage711Writable() {
  const gate = await requireMvpUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: STAGE711_ARTIFACT_KEY,
    lockedMessage: 'Boundary calibration (7.1.1) is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireStage712Writable() {
  const gate = await requireMvpUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [STAGE711_ARTIFACT_KEY],
    missingMessage: 'Boundary + Pathway (7.1.1) must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: STAGE712_ARTIFACT_KEY,
    lockedMessage: 'Candidates + Journeys (7.1.2) is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireStage713Writable() {
  const gate = await requireMvpUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [STAGE711_ARTIFACT_KEY, STAGE712_ARTIFACT_KEY],
    missingMessage: 'Candidates + Journeys (7.1.2) must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: STAGE713_ARTIFACT_KEY,
    lockedMessage: 'Refine (7.1.3) is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requirePrdWritable() {
  const gate = await requireMvpUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [STAGE711_ARTIFACT_KEY, STAGE712_ARTIFACT_KEY, STAGE713_ARTIFACT_KEY],
    missingMessage: 'Refine (7.1.3) must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Phase 7.1 MVP Scoping is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}
