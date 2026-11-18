import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
  prereqJson,
  requireSessionUser,
} from '@/lib/founder-fit/prerequisites';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { PHASE71_MASTER_ARTIFACT_KEY } from '@/lib/mvp/artifacts/keys';
import {
  PHASE72_MASTER_ARTIFACT_KEY,
  STAGE721_HOMEPAGE_ARTIFACT_KEY,
} from '@/lib/mvp-launch/artifacts/keys';

export { prereqJson };

export async function requireMvpLaunchUnlocked() {
  const session = await requireSessionUser();
  if (!session.ok) return session;

  const progress = await getFounderStageProgress(session.user.tenantId, session.user.userId);
  const stage = progress.find((row) => row.stageId === 'mvp_launch');
  if (!stage || stage.status === 'locked') {
    return {
      ok: false as const,
      failure: {
        status: 403 as const,
        error: 'MVP Launch is locked until Phase 7.1 Final PRD is locked',
      },
    };
  }

  const phase71 = await getLatestArtifact({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE71_MASTER_ARTIFACT_KEY,
  });
  if (phase71?.status !== 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 7.1 master must be locked first' },
    };
  }

  return session;
}

export async function requireHomepageWritable() {
  const gate = await requireMvpLaunchUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: STAGE721_HOMEPAGE_ARTIFACT_KEY,
    lockedMessage: 'Homepage copy (7.2.1) is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireHomepageLocked() {
  const gate = await requireMvpLaunchUnlocked();
  if (!gate.ok) return gate;
  const prior = await assertArtifactsLocked({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKeys: [STAGE721_HOMEPAGE_ARTIFACT_KEY],
    missingMessage: 'Homepage copy (7.2.1) must be approved first',
  });
  if (prior) return { ok: false as const, failure: prior };
  return gate;
}

export async function requirePhase72Writable() {
  const gate = await requireMvpLaunchUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE72_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Soft-launch baseline (7.2) is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}
