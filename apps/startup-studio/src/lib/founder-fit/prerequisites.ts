import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { STAGE1_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage1-schema';
import { STAGE2_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage2-schema';
import { STAGE3_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage3-schema';
import { PHASE1_MASTER_ARTIFACT_KEY } from '@/lib/founder-fit/artifacts/stage4-schema';
import { getSessionUser } from '@/lib/auth/session';
import { hasIdeationStarted } from '@/lib/ideation/has-started';

export type PrereqFailure = {
  status: 401 | 403 | 409;
  error: string;
};

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) {
    return { ok: false as const, failure: { status: 401 as const, error: 'Unauthorized' } };
  }
  return { ok: true as const, user };
}

export async function isArtifactLocked(input: {
  tenantId: string;
  userId: string;
  artifactKey: string;
}): Promise<boolean> {
  const row = await getLatestArtifact(input);
  return row?.status === 'locked';
}

export async function assertArtifactsLocked(input: {
  tenantId: string;
  userId: string;
  artifactKeys: string[];
  missingMessage: string;
}): Promise<PrereqFailure | null> {
  for (const artifactKey of input.artifactKeys) {
    if (!(await isArtifactLocked({ ...input, artifactKey }))) {
      return { status: 403, error: input.missingMessage };
    }
  }
  return null;
}

export async function assertArtifactWritable(input: {
  tenantId: string;
  userId: string;
  artifactKey: string;
  lockedMessage: string;
}): Promise<PrereqFailure | null> {
  if (await isArtifactLocked(input)) {
    return { status: 409, error: input.lockedMessage };
  }
  return null;
}

export function prereqJson(failure: PrereqFailure) {
  return NextResponse.json({ error: failure.error }, { status: failure.status });
}

async function assertIdeationNotStarted(
  tenantId: string,
  userId: string,
): Promise<PrereqFailure | null> {
  if (await hasIdeationStarted(tenantId, userId)) {
    return {
      status: 409,
      error: 'Founder Fit is locked after Ideation starts. Reset Ideation later to revise Phase 1.',
    };
  }
  return null;
}

/** Stage 1 draft/lock: session + Stage 1 not already locked. */
export async function requireProfileWritable() {
  const session = await requireSessionUser();
  if (!session.ok) return session;
  const ideationGate = await assertIdeationNotStarted(session.user.tenantId, session.user.userId);
  if (ideationGate) return { ok: false as const, failure: ideationGate };
  const locked = await assertArtifactWritable({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: STAGE1_ARTIFACT_KEY,
    lockedMessage: 'Stage 1 is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return session;
}

/** Uploads/parse during Step 1 only — reject once Stage 1 is locked. */
export async function requireProfileUploadWritable() {
  return requireProfileWritable();
}

/** Stage 2: Stage 1 locked, Stage 2 writable. */
export async function requireMindsetWritable() {
  const session = await requireSessionUser();
  if (!session.ok) return session;
  const ideationGate = await assertIdeationNotStarted(session.user.tenantId, session.user.userId);
  if (ideationGate) return { ok: false as const, failure: ideationGate };
  const prior = await assertArtifactsLocked({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKeys: [STAGE1_ARTIFACT_KEY],
    missingMessage: 'Stage 1 must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: STAGE2_ARTIFACT_KEY,
    lockedMessage: 'Stage 2 is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return session;
}

/** Stage 3: Stages 1–2 locked, Stage 3 writable. */
export async function requireCapabilityWritable() {
  const session = await requireSessionUser();
  if (!session.ok) return session;
  const ideationGate = await assertIdeationNotStarted(session.user.tenantId, session.user.userId);
  if (ideationGate) return { ok: false as const, failure: ideationGate };
  const prior = await assertArtifactsLocked({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKeys: [STAGE1_ARTIFACT_KEY, STAGE2_ARTIFACT_KEY],
    missingMessage: 'Stages 1 and 2 must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: STAGE3_ARTIFACT_KEY,
    lockedMessage: 'Stage 3 is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return session;
}

/** Stage 4 / Phase 1 lock: Stages 1–3 locked, master writable. */
export async function requireFmfWritable() {
  const session = await requireSessionUser();
  if (!session.ok) return session;
  const ideationGate = await assertIdeationNotStarted(session.user.tenantId, session.user.userId);
  if (ideationGate) return { ok: false as const, failure: ideationGate };
  const prior = await assertArtifactsLocked({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKeys: [STAGE1_ARTIFACT_KEY, STAGE2_ARTIFACT_KEY, STAGE3_ARTIFACT_KEY],
    missingMessage: 'Stages 1–3 must be locked first',
  });
  if (prior) return { ok: false as const, failure: prior };
  const locked = await assertArtifactWritable({
    tenantId: session.user.tenantId,
    userId: session.user.userId,
    artifactKey: PHASE1_MASTER_ARTIFACT_KEY,
    lockedMessage: 'Phase 1 is already locked',
  });
  if (locked) return { ok: false as const, failure: locked };
  return session;
}
