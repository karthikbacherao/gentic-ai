import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
  prereqJson,
  requireSessionUser,
  type PrereqFailure,
} from '@/lib/founder-fit/prerequisites';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { PHASE2_MASTER_ARTIFACT_KEY } from '@/lib/ideation/artifacts/phase2-master-schema';
import {
  DOSSIER_ARTIFACT_KEY,
  PHASE3_MASTER_ARTIFACT_KEY,
  PRIMARY_LOG_ARTIFACT_KEY,
  SCOPE_ARTIFACT_KEY,
} from '@/lib/market-research/artifacts/keys';

export { prereqJson };

export async function requireMarketResearchUnlocked() {
  const session = await requireSessionUser();
  if (!session.ok) return session;

  const progress = await getFounderStageProgress(session.user.tenantId, session.user.userId);
  const stage = progress.find((row) => row.stageId === 'market_research');
  if (!stage || stage.status === 'locked') {
    return {
      ok: false as const,
      failure: {
        status: 403 as const,
        error: 'Market Research is locked until Phase 2 Ideation completes',
      },
    };
  }

  const phase2 = await getLatestArtifact({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE2_MASTER_ARTIFACT_KEY,
  });
  if (phase2?.status !== 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 2 master must be locked first' },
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

export async function requireScopeWritable() {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: SCOPE_ARTIFACT_KEY,
    lockedMessage: 'Research scope is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireSecondaryWritable() {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [SCOPE_ARTIFACT_KEY],
    'Research scope must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: DOSSIER_ARTIFACT_KEY,
    lockedMessage: 'Secondary dossier is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireSufficiencyWritable() {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [SCOPE_ARTIFACT_KEY, DOSSIER_ARTIFACT_KEY],
    'Secondary dossier must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PRIMARY_LOG_ARTIFACT_KEY,
    lockedMessage: 'Primary validation log is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireSizingWritable() {
  const gate = await requireMarketResearchUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [SCOPE_ARTIFACT_KEY, DOSSIER_ARTIFACT_KEY, PRIMARY_LOG_ARTIFACT_KEY],
    'Sufficiency gate must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE3_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Phase 3 is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}
