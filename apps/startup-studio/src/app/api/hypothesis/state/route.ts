import { NextResponse } from 'next/server';
import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFounderStageProgress } from '@/lib/founder-fit/progress';
import {
  emptyFormulationDraft,
  FORMULATION_ARTIFACT_KEY,
  type FormulationDraft,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  emptyLeanCanvasDraft,
  CANVAS_ARTIFACT_KEY,
  type LeanCanvasDraft,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import {
  emptyRatDraft,
  type RatDraft,
} from '@/lib/hypothesis/artifacts/rat-schema';
import {
  PHASE5_MASTER_ARTIFACT_KEY,
  type Phase5Master,
} from '@/lib/hypothesis/artifacts/phase5-master-schema';
import { loadPhase4Ingest } from '@/lib/hypothesis/ingest/phase4-ingest';
import {
  prereqJson,
  requireHypothesisUnlocked,
} from '@/lib/hypothesis/prerequisites';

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

function ratFromPhase5(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): { draft: RatDraft; locked: boolean; master: Phase5Master | null } {
  if (!artifact) return { draft: emptyRatDraft(), locked: false, master: null };
  const payload = artifact.payload as {
    draft?: RatDraft;
    locked?: Phase5Master;
  } & Partial<Phase5Master>;

  if (artifact.status === 'locked') {
    const master =
      payload.locked?.status === 'COMPLETED & LOCKED'
        ? payload.locked
        : payload.status === 'COMPLETED & LOCKED'
          ? (payload as Phase5Master)
          : null;
    if (master) {
      return {
        draft: {
          assumptions: master.assumptions,
          top3AssumptionIds: master.top3AssumptionIds,
          backlogAssumptionIds: master.backlogAssumptionIds || [],
        },
        locked: true,
        master,
      };
    }
  }

  if (payload.draft) {
    return {
      draft: { ...emptyRatDraft(), ...payload.draft },
      locked: false,
      master: null,
    };
  }

  return { draft: emptyRatDraft(), locked: false, master: null };
}

export async function GET() {
  const gate = await requireHypothesisUnlocked();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const progress = await getFounderStageProgress(user.tenantId, user.userId);
  const hypothesis = progress.find((row) => row.stageId === 'hypothesis');
  const ingest = await loadPhase4Ingest(user.tenantId, user.userId);

  const [formulation, canvas, phase5] = await Promise.all([
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: FORMULATION_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: CANVAS_ARTIFACT_KEY,
    }),
    getLatestArtifact({
      tenantId: user.tenantId,
      userId: user.userId,
      artifactKey: PHASE5_MASTER_ARTIFACT_KEY,
    }),
  ]);

  const rat = ratFromPhase5(phase5);

  return NextResponse.json({
    hypothesis: {
      status: hypothesis?.status,
      currentStep: hypothesis?.currentStep,
      currentScreen: hypothesis?.currentScreen,
    },
    ingest,
    formulation: draftFromArtifact<FormulationDraft>(formulation, emptyFormulationDraft()),
    canvas: draftFromArtifact<LeanCanvasDraft>(canvas, emptyLeanCanvasDraft()),
    rat: {
      draft: rat.draft,
      locked: rat.locked,
      payload: phase5?.payload || null,
      master: rat.master,
    },
  });
}
