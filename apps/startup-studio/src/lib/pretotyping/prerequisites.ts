import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
  prereqJson,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { PHASE5_MASTER_ARTIFACT_KEY } from '@/lib/hypothesis/artifacts/keys';
import {
  PHASE6_MASTER_ARTIFACT_KEY,
  STAGE61_ARTIFACT_KEY,
  STAGE62_ARTIFACT_KEY,
  STAGE63_COPY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';

export { prereqJson };

export async function requirePretotypingUnlocked() {
  const session = await requireSessionUser();
  if (!session.ok) return session;

  const progress = await getFounderStageProgress(session.user.tenantId, session.user.userId);
  const stage = progress.find((row) => row.stageId === 'pretotyping');
  if (!stage || stage.status === 'locked') {
    return {
      ok: false as const,
      failure: {
        status: 403 as const,
        error: 'Pretotyping is locked until Phase 5 Hypothesis completes',
      },
    };
  }

  const phase5 = await getLatestArtifact({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
  });
  if (phase5?.status !== 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 5 master must be locked first' },
    };
  }

  return session;
}

export async function requireStage61Writable() {
  const gate = await requirePretotypingUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: STAGE61_ARTIFACT_KEY,
    lockedMessage: 'ICP refinement (Stage 6.1) is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireStage62Writable() {
  const gate = await requirePretotypingUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [STAGE61_ARTIFACT_KEY],
    missingMessage: 'ICP refinement (Stage 6.1) must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: STAGE62_ARTIFACT_KEY,
    lockedMessage: 'Landing experiment playbook (Stage 6.2) is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireStage62Locked() {
  const gate = await requirePretotypingUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [STAGE61_ARTIFACT_KEY, STAGE62_ARTIFACT_KEY],
    missingMessage: 'Landing experiment playbook (Stage 6.2) must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  return gate;
}

/** Writable while Phase 6 master is not locked (copy/build/measure iterate). */
export async function requireStage63Writable() {
  const gate = await requireStage62Locked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE6_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Phase 6 Pretotyping is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireStage63CopyArtifactWritable() {
  const gate = await requireStage63Writable();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    lockedMessage: 'Landing copy artifact is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}
