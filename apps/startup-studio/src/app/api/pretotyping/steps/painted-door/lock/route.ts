import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updatePretotypingCursor } from '@/lib/founder-fit/progress';
import { getEventsService } from '@/lib/db';
import { upsertFact } from '@/lib/workspace-memory/facts';
import {
  PHASE6_MASTER_ARTIFACT_KEY,
  STAGE62_ARTIFACT_KEY,
  STAGE63_COPY_ARTIFACT_KEY,
  STAGE63_DEPLOY_ARTIFACT_KEY,
} from '@/lib/pretotyping/artifacts/keys';
import {
  emptyStage62Draft,
  type Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  emptyStage63CopyDraft,
  emptyStage63DeployDraft,
  formatStage63CopyParseError,
  normalizeStage63CopyDraft,
  stage63CopyDraftSchema,
  validatePhase6Lock,
  validateQualitativeFollowUpsComplete,
  type Stage63CopyDraft,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { aggregatePaintedDoorFunnel } from '@/lib/pretotyping/painted-door/funnel';
import { prereqJson, requireStage63Writable } from '@/lib/pretotyping/prerequisites';
import { syncPretotypingUnlock } from '@/lib/pretotyping/sync-unlock';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrap<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  empty: () => T,
): T {
  if (!artifact) return empty();
  const payload = artifact.payload as { draft?: T; locked?: T };
  if (payload?.locked) return { ...empty(), ...payload.locked };
  if (payload?.draft) return { ...empty(), ...payload.draft };
  return { ...empty(), ...(payload as T) };
}

export async function POST(request: NextRequest) {
  const gate = await requireStage63Writable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as {
    draft?: unknown;
    sampleGateBypass?: boolean;
  };

  const copyArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE63_COPY_ARTIFACT_KEY,
  });
  let copy = unwrap<Stage63CopyDraft>(copyArt, emptyStage63CopyDraft);
  if (body.draft) {
    // Prefer client measure edits (follow-ups / bypass) merged onto stored pages so
    // lock still works if the browser draft drifted from the approved artifact.
    const incoming = body.draft as Partial<Stage63CopyDraft>;
    const merged: Stage63CopyDraft = {
      ...copy,
      ...incoming,
      pages:
        Array.isArray(incoming.pages) && incoming.pages.length > 0
          ? incoming.pages
          : copy.pages,
      qualitativeFollowUps: Array.isArray(incoming.qualitativeFollowUps)
        ? incoming.qualitativeFollowUps
        : copy.qualitativeFollowUps,
      sampleGateBypass:
        typeof incoming.sampleGateBypass === 'boolean'
          ? incoming.sampleGateBypass
          : copy.sampleGateBypass,
      processStep: incoming.processStep || copy.processStep || 'measure',
    };
    const normalized = normalizeStage63CopyDraft(merged);
    const followUpErr = validateQualitativeFollowUpsComplete(normalized.qualitativeFollowUps);
    if (followUpErr) {
      return NextResponse.json({ error: followUpErr }, { status: 400 });
    }
    const parsed = stage63CopyDraftSchema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: formatStage63CopyParseError(parsed.error),
          details: parsed.error.flatten(),
        },
        { status: 400 },
      );
    }
    copy = parsed.data as Stage63CopyDraft;
  }
  if (typeof body.sampleGateBypass === 'boolean') {
    copy = { ...copy, sampleGateBypass: body.sampleGateBypass };
  }

  const deploy = unwrap<Stage63DeployDraft>(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE63_DEPLOY_ARTIFACT_KEY,
    }),
    emptyStage63DeployDraft,
  );
  const stage62 = unwrap<Stage62Draft>(
    await getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: STAGE62_ARTIFACT_KEY,
    }),
    emptyStage62Draft,
  );

  const eventsRes = await getEventsService().listByTenant({
    tenantId: user.tenantId,
    eventTypes: [
      'page_view',
      'cta_click',
      'email_submit',
      'survey_start',
      'survey_complete',
    ],
  });
  const events = eventsRes.success ? eventsRes.data : [];
  const funnel = aggregatePaintedDoorFunnel({
    events,
    copy,
    deploy,
    experiments: stage62.experiments,
  });

  const err = validatePhase6Lock({
    copy,
    deploy,
    funnelArms: funnel.arms,
  });
  if (err) return NextResponse.json({ error: err }, { status: 400 });

  // Persist measure fields on copy draft before master lock
  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: STAGE63_COPY_ARTIFACT_KEY,
    payload: {
      draft: { ...copy, processStep: 'measure' },
      locked: copyArt?.status === 'locked' ? copy : undefined,
    },
  });

  const lockedAt = new Date().toISOString();
  const master = {
    status: 'COMPLETED & LOCKED' as const,
    copyRef: 'stage_6_3_landing_copy' as const,
    deployRef: 'stage_6_3_landing_deploy' as const,
    funnelSummary: funnel.arms.map((a) => ({
      expId: a.expId,
      visitors: a.visitors,
      signupRate: a.signupRate,
      crHigh: a.crHigh,
      sampleMet: a.sampleMet,
      sampleGateBypass: copy.sampleGateBypass || undefined,
      verdict: (a.verdict === 'pending' ? 'iterate' : a.verdict) as
        | 'pass'
        | 'iterate'
        | 'fail',
    })),
    qualitativeFollowUps: { count: copy.qualitativeFollowUps.length, minRequired: 3 as const },
    phase7Gateway: { status: 'UNLOCKED' as const, nextPhase: 'mvp' as const },
    lockIdeTabRemainsActive: true as const,
    lockedAt,
  };

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'pretotyping',
    artifactKey: PHASE6_MASTER_ARTIFACT_KEY,
    payload: { locked: master, draft: master },
  });

  await upsertFact({
    tenantId: user.tenantId,
    userId: user.userId,
    factKey: 'gate.phase7.unlocked',
    namespace: 'pretotyping',
    value: true,
    status: 'committed',
    sourceArtifactKey: PHASE6_MASTER_ARTIFACT_KEY,
  });

  await updatePretotypingCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'painted_door',
    currentScreen: 'report',
  });

  await syncPretotypingUnlock({ tenantId: user.tenantId, userId: user.userId });

  return NextResponse.json({
    locked: true,
    master,
    mvpUnlocked: true,
    ideUnlocked: false,
  });
}
