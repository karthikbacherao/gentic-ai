import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
  prereqJson,
  requireSessionUser,
  type PrereqFailure,
} from '@/lib/founder-fit/prerequisites';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { PHASE3_MASTER_ARTIFACT_KEY } from '@/lib/market-research/artifacts/keys';
import {
  BOARD_ARTIFACT_KEY,
  ICP_ARTIFACT_KEY,
  PHASE4_MASTER_ARTIFACT_KEY,
  PLAYBOOK_ARTIFACT_KEY,
} from '@/lib/problem-validation/artifacts/keys';

export { prereqJson };

export async function requireValidationUnlocked() {
  const session = await requireSessionUser();
  if (!session.ok) return session;

  const progress = await getFounderStageProgress(session.user.tenantId, session.user.userId);
  const stage = progress.find((row) => row.stageId === 'validation');
  if (!stage || stage.status === 'locked') {
    return {
      ok: false as const,
      failure: {
        status: 403 as const,
        error: 'Problem Validation is locked until Phase 3 Market Research completes',
      },
    };
  }

  const phase3 = await getLatestArtifact({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
  });
  if (phase3?.status !== 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 3 master must be locked first' },
    };
  }

  return session;
}

async function requirePriorLocked(
  tenantId: string,
  userId: string,
  artifactKeys: string[],
  missingMessage: string,
): Promise<PrereqFailure | null> {
  return assertArtifactsLocked({ tenantId, userId, artifactKeys, missingMessage });
}

export async function requireIcpWritable() {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: ICP_ARTIFACT_KEY,
    lockedMessage: 'ICP prioritization is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requirePlaybookWritable() {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [ICP_ARTIFACT_KEY],
    'ICP prioritization must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PLAYBOOK_ARTIFACT_KEY,
    lockedMessage: 'Discovery playbook is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

/**
 * Board remains appendable after Stage 3 lock until Phase 4 master locks.
 * Writable check only blocks when Phase 4 master is locked.
 */
export async function requireBoardMutable() {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [ICP_ARTIFACT_KEY, PLAYBOOK_ARTIFACT_KEY],
    'ICP and discovery playbook must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };

  const phase4 = await getLatestArtifact({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
  });
  if (phase4?.status === 'locked') {
    return {
      ok: false as const,
      failure: {
        status: 403 as const,
        error: 'Phase 4 is locked — interview corpus is frozen',
      },
    };
  }
  return gate;
}

export async function requireSynthesisWritable() {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [ICP_ARTIFACT_KEY, PLAYBOOK_ARTIFACT_KEY, BOARD_ARTIFACT_KEY],
    'Validation Board must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Phase 4 master is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}
