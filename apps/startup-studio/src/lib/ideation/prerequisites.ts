import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { PHASE1_MASTER_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage4-schema';
import {
  assertArtifactWritable,
  assertArtifactsLocked,
  prereqJson,
  requireSessionUser,
  type PrereqFailure,
} from '@/lib/founder-fit/prerequisites';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { BACKLOG_ARTIFACT_KEY } from '@/lib/ideation/artifacts/backlog-schema';
import { BOUNDARY_ARTIFACT_KEY } from '@/lib/ideation/artifacts/boundary-schema';
import { FRAMEWORK_ARTIFACT_KEY } from '@/lib/ideation/artifacts/framework-schema';
import { PHASE2_MASTER_ARTIFACT_KEY } from '@/lib/ideation/artifacts/phase2-master-schema';
import { TRIAGE_ARTIFACT_KEY } from '@/lib/ideation/artifacts/triage-schema';
export { prereqJson };

export async function requireIdeationUnlocked() {
  const session = await requireSessionUser();
  if (!session.ok) return session;

  const progress = await getFounderStageProgress(session.user.tenantId, session.user.userId);
  const ideation = progress.find((row) => row.stageId === 'ideation');
  if (!ideation || ideation.status === 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Ideation is locked until Phase 1 unlocks it' },
    };
  }

  // Stage progress is the product source of truth for nav unlock. Ops may set
  // ideation=active for testing even when FMF gate was red — allow that path.
  if (ideation.status === 'active') {
    return session;
  }

  const phase1 = await getLatestArtifact({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE1_MASTER_ARTIFACT_KEY,
  });
  if (phase1?.status !== 'locked') {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 1 master must be locked first' },
    };
  }

  const master = phase1.payload as { master?: { unlockIdeation?: boolean } } | null;
  if (master?.master?.unlockIdeation === false) {
    return {
      ok: false as const,
      failure: { status: 403 as const, error: 'Phase 1 gate blocks Ideation' },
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

export async function requireBoundaryWritable() {
  const gate = await requireIdeationUnlocked();
  if (!gate.ok) return gate;
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: BOUNDARY_ARTIFACT_KEY,
    lockedMessage: 'Search boundary is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireFrameworkWritable() {
  const gate = await requireIdeationUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [BOUNDARY_ARTIFACT_KEY],
    'Search boundary must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: FRAMEWORK_ARTIFACT_KEY,
    lockedMessage: 'Framework selection is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireDiscoveryWritable() {
  const gate = await requireIdeationUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [BOUNDARY_ARTIFACT_KEY, FRAMEWORK_ARTIFACT_KEY],
    'Boundary and framework must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: BACKLOG_ARTIFACT_KEY,
    lockedMessage: 'Problem backlog is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireTriageWritable() {
  const gate = await requireIdeationUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [BOUNDARY_ARTIFACT_KEY, FRAMEWORK_ARTIFACT_KEY, BACKLOG_ARTIFACT_KEY],
    'Discovery backlog must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: TRIAGE_ARTIFACT_KEY,
    lockedMessage: 'Triage is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export async function requireHypothesesWritable() {
  const gate = await requireIdeationUnlocked();
  if (!gate.ok) return gate;
  const prior = await requirePriorLocked(
    gate.user.tenantId,
    gate.user.userId,
    [
      BOUNDARY_ARTIFACT_KEY,
      FRAMEWORK_ARTIFACT_KEY,
      BACKLOG_ARTIFACT_KEY,
      TRIAGE_ARTIFACT_KEY,
    ],
    'Triage shortlist must be locked first',
  );
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
    artifactKey: PHASE2_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Phase 2 is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return gate;
}

export { hasIdeationStarted } from '@/lib/ideation/has-started';
