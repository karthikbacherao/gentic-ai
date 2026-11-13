import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import {
  BOARD_ARTIFACT_KEY,
  emptyBoardDraft,
} from '@/lib/problem-validation/artifacts/board-schema';
import {
  ICP_ARTIFACT_KEY,
  emptyIcpDraft,
} from '@/lib/problem-validation/artifacts/icp-schema';
import {
  PHASE4_MASTER_ARTIFACT_KEY,
  emptySynthesisDraft,
  synthesisDraftFromPhase4Payload,
} from '@/lib/problem-validation/artifacts/phase4-master-schema';
import {
  PLAYBOOK_ARTIFACT_KEY,
  emptyPlaybookDraft,
} from '@/lib/problem-validation/artifacts/playbook-schema';
import {
  prereqJson,
  requireValidationUnlocked,
} from '@/lib/problem-validation/prerequisites';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function draftFromArtifact<T>(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
  fallback: T,
): { draft: T; locked: boolean; payload: unknown } {
  if (!artifact) return { draft: fallback, locked: false, payload: null };
  const payload = artifact.payload as { draft?: T; locked?: unknown } | T;
  const draft =
    payload && typeof payload === 'object' && 'draft' in payload && payload.draft
      ? ({ ...fallback, ...(payload.draft as object) } as T)
      : ({ ...fallback, ...(payload as object) } as T);
  return { draft, locked: artifact.status === 'locked', payload: artifact.payload };
}

export async function GET() {
  const gate = await requireValidationUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const validation = progress.find((row) => row.stageId === 'validation');

  const [icp, playbook, board, phase4] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: ICP_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PLAYBOOK_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: BOARD_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
    }),
  ]);

  return NextResponse.json({
    validation: {
      status: validation?.status,
      currentStep: validation?.currentStep,
      currentScreen: validation?.currentScreen,
    },
    icp: draftFromArtifact(icp, emptyIcpDraft()),
    playbook: draftFromArtifact(playbook, emptyPlaybookDraft()),
    board: draftFromArtifact(board, emptyBoardDraft()),
    synthesis: {
      draft: phase4?.payload
        ? synthesisDraftFromPhase4Payload(phase4.payload)
        : emptySynthesisDraft(),
      locked: phase4?.status === 'locked',
      payload: phase4?.payload || null,
    },
  });
}
