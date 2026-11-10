import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { prereqJson, requireSessionUser } from '@/lib/founder-fit/prerequisites';
import {
  STAGE1_ARTIFACT_KEY,
  emptyStage1Draft,
  type Stage1ProfileDraft,
} from '@/lib/founder-fit/artifacts/stage1-schema';
import {
  STAGE2_ARTIFACT_KEY,
  emptyStage2Draft,
  type Stage2MindsetDraft,
} from '@/lib/founder-fit/artifacts/stage2-schema';
import {
  STAGE3_ARTIFACT_KEY,
  emptyStage3Draft,
  type Stage3CapabilityDraft,
} from '@/lib/founder-fit/artifacts/stage3-schema';
import {
  PHASE1_MASTER_ARTIFACT_KEY,
  STAGE4_ARTIFACT_KEY,
  emptyStage4Draft,
  type Stage4FmfDraft,
} from '@/lib/founder-fit/artifacts/stage4-schema';
import { probesFromStage1Draft } from '@/lib/founder-fit/probes/from-stage1';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import { getFacts } from '@/lib/workspace-memory/facts';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function extractStage1Draft(payload: unknown): Stage1ProfileDraft {
  if (!payload || typeof payload !== 'object') return emptyStage1Draft();
  const record = payload as { draft?: unknown };
  const draftSource =
    record.draft && typeof record.draft === 'object' ? record.draft : payload;
  return { ...emptyStage1Draft(), ...(draftSource as Stage1ProfileDraft) };
}

function extractStage2Draft(payload: unknown): Stage2MindsetDraft {
  if (!payload || typeof payload !== 'object') return emptyStage2Draft();
  const record = payload as { draft?: unknown };
  const draftSource =
    record.draft && typeof record.draft === 'object' ? record.draft : payload;
  return { ...emptyStage2Draft(), ...(draftSource as Stage2MindsetDraft) };
}

function extractStage3Draft(payload: unknown): Stage3CapabilityDraft {
  if (!payload || typeof payload !== 'object') return emptyStage3Draft();
  const record = payload as { draft?: unknown };
  const draftSource =
    record.draft && typeof record.draft === 'object' ? record.draft : payload;
  return { ...emptyStage3Draft(), ...(draftSource as Stage3CapabilityDraft) };
}

function extractStage4Draft(payload: unknown): Stage4FmfDraft {
  if (!payload || typeof payload !== 'object') return emptyStage4Draft();
  const record = payload as { draft?: unknown };
  const draftSource =
    record.draft && typeof record.draft === 'object' ? record.draft : payload;
  return { ...emptyStage4Draft(), ...(draftSource as Stage4FmfDraft) };
}

export async function GET() {
  const session = await requireSessionUser();
  if (!session.ok) return prereqJson(session.failure);
  const user = session.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const founderFit = progress.find((row) => row.stageId === 'founder_fit');
  const stage1Artifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE1_ARTIFACT_KEY,
  });
  const stage2Artifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE2_ARTIFACT_KEY,
  });
  const stage3Artifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE3_ARTIFACT_KEY,
  });
  const stage4Artifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: STAGE4_ARTIFACT_KEY,
  });
  const phase1Artifact = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: PHASE1_MASTER_ARTIFACT_KEY,
  });
  const stage1Draft = extractStage1Draft(stage1Artifact?.payload);
  const draftFacts = await getFacts({
    tenantId: user.tenantId,
    userId: user.userId,
    namespaces: [
      'profile',
      'network',
      'agent',
      'mindset',
      'guardrail',
      'capability',
      'fmf',
      'gate',
    ],
  });

  const stage4DraftFromMaster =
    phase1Artifact?.status === 'locked'
      ? extractStage4Draft(phase1Artifact.payload)
      : extractStage4Draft(stage4Artifact?.payload);

  return NextResponse.json({
    progress,
    founderFit: {
      currentStep: founderFit?.currentStep || 'profile',
      currentScreen: founderFit?.currentScreen || 'explainer',
      status: founderFit?.status || 'active',
    },
    stage1: {
      artifactStatus: stage1Artifact?.status || null,
      version: stage1Artifact?.version || null,
      draft: stage1Draft,
      locked: stage1Artifact?.status === 'locked',
    },
    stage2: {
      artifactStatus: stage2Artifact?.status || null,
      version: stage2Artifact?.version || null,
      draft: extractStage2Draft(stage2Artifact?.payload),
      locked: stage2Artifact?.status === 'locked',
      probes: probesFromStage1Draft(stage1Draft),
    },
    stage3: {
      artifactStatus: stage3Artifact?.status || null,
      version: stage3Artifact?.version || null,
      draft: extractStage3Draft(stage3Artifact?.payload),
      locked: stage3Artifact?.status === 'locked',
    },
    stage4: {
      artifactStatus: stage4Artifact?.status || phase1Artifact?.status || null,
      version: phase1Artifact?.version || stage4Artifact?.version || null,
      draft: stage4DraftFromMaster,
      locked: phase1Artifact?.status === 'locked',
      unlockIdeation: phase1Artifact?.status === 'locked'
        ? Boolean(
            (phase1Artifact.payload as { master?: { unlockIdeation?: boolean } } | null)
              ?.master?.unlockIdeation ??
              (phase1Artifact.payload as { locked?: { phase_1_master?: { unlock_ideation?: boolean } } } | null)
                ?.locked?.phase_1_master?.unlock_ideation,
          )
        : false,
    },
    facts: draftFacts,
  });
}
