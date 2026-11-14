import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateHypothesisCursor } from '@/lib/founder-fit/progress';
import {
  emptyFormulationDraft,
  FORMULATION_ARTIFACT_KEY,
  type FormulationDraft,
  type Stage51Formulation,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  emptyLeanCanvasDraft,
  CANVAS_ARTIFACT_KEY,
  leanCanvasDraftSchema,
  stage52LeanCanvasSchema,
  teasersFromBody,
  validateCanvasForLock,
  type LeanCanvasDraft,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import { businessPathwayIdSchema, type BusinessPathwayId } from '@/lib/hypothesis/artifacts/pathways';
import { loadPhase4Ingest } from '@/lib/hypothesis/ingest/phase4-ingest';
import { selectBusinessPathway } from '@/lib/hypothesis/pathways/select-business-pathway';
import {
  prereqJson,
  requireCanvasWritable,
} from '@/lib/hypothesis/prerequisites';
import { resolveHypothesisProvider } from '@/lib/hypothesis/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function parseBusinessPathway(raw: string | null): BusinessPathwayId | undefined {
  if (!raw) return undefined;
  const parsed = businessPathwayIdSchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

function unwrapFormulation(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): FormulationDraft | null {
  if (!artifact || artifact.status !== 'locked') return null;
  const payload = artifact.payload as {
    locked?: Stage51Formulation;
    draft?: FormulationDraft;
  };
  if (payload.locked) {
    return {
      ...emptyFormulationDraft(),
      hypothesisPathwayId: payload.locked.hypothesisPathwayId,
      pathwayOverrideReason: payload.locked.pathwayOverrideReason,
      painFeatureMatrix: payload.locked.painFeatureMatrix,
      phase4GuardrailsAcknowledged: payload.locked.phase4GuardrailsAcknowledged,
      a1: payload.locked.a1,
      a2: payload.locked.a2,
      a3: payload.locked.a3,
    };
  }
  return null;
}

function unwrapCanvas(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): LeanCanvasDraft {
  if (!artifact) return emptyLeanCanvasDraft();
  const payload = artifact.payload as { draft?: LeanCanvasDraft; locked?: LeanCanvasDraft };
  if (payload?.draft) return { ...emptyLeanCanvasDraft(), ...payload.draft };
  return { ...emptyLeanCanvasDraft(), ...(payload as LeanCanvasDraft) };
}

function refreshTeasers(draft: LeanCanvasDraft): LeanCanvasDraft {
  if (draft.businessPathwayId !== 'B1_lean_canvas_nfx' || !draft.b1?.blocks) return draft;
  return {
    ...draft,
    b1: {
      ...draft.b1,
      blocks: draft.b1.blocks.map((b) => ({
        ...b,
        teaserBullets: b.teaserBullets?.length
          ? b.teaserBullets
          : teasersFromBody(b.bodyMarkdown || ''),
      })),
    },
  };
}

export async function GET(request: NextRequest) {
  const gate = await requireCanvasWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const formulationArt = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: FORMULATION_ARTIFACT_KEY,
  });
  const formulation = unwrapFormulation(formulationArt);
  if (!formulation) {
    return NextResponse.json({ error: 'Formulation must be locked first' }, { status: 403 });
  }

  const requestedRaw = request.nextUrl.searchParams.get('pathway');
  if (requestedRaw && !parseBusinessPathway(requestedRaw)) {
    return NextResponse.json({ error: `Unknown pathway: ${requestedRaw}` }, { status: 400 });
  }
  const requested = parseBusinessPathway(requestedRaw);

  const ingest = await loadPhase4Ingest(user.tenantId, user.userId);
  const selection = selectBusinessPathway({
    track: ingest.founderTrack,
    override: requested,
    overrideReason: requested ? 'Founder selected pathway in questionnaire' : undefined,
  });
  const provider = resolveHypothesisProvider();
  const result = await provider.generateLeanCanvas({
    ingest,
    formulation,
    pathway: selection.selected,
  });

  const draft = refreshTeasers({
    ...result.data,
    businessPathwayId: selection.selected,
    pathwayOverrideReason:
      requested && requested !== selection.recommended
        ? 'Founder selected pathway in questionnaire'
        : result.data.pathwayOverrideReason,
    formulationRef: FORMULATION_ARTIFACT_KEY,
  });

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: CANVAS_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateHypothesisCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'canvas',
    currentScreen: 'form',
  });

  return NextResponse.json({
    draft,
    providerId: result.providerId,
    model: result.model,
    pathwaySelection: selection,
  });
}

export async function PUT(request: NextRequest) {
  const gate = await requireCanvasWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json()) as { draft?: unknown };
  const parsed = leanCanvasDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid canvas draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const draft = refreshTeasers({
    ...parsed.data,
    formulationRef: FORMULATION_ARTIFACT_KEY,
  });

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: CANVAS_ARTIFACT_KEY,
    payload: { draft },
  });

  await updateHypothesisCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'canvas',
    currentScreen: 'form',
  });

  return NextResponse.json({ draft });
}

export async function POST(request: NextRequest) {
  const gate = await requireCanvasWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: CANVAS_ARTIFACT_KEY,
  });
  const draft = refreshTeasers(
    body.draft ? leanCanvasDraftSchema.parse(body.draft) : unwrapCanvas(existing),
  );

  const error = validateCanvasForLock(draft);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const locked: Record<string, unknown> = {
    status: 'COMPLETED & LOCKED' as const,
    schemaVersion: '5.1.0' as const,
    businessPathwayId: draft.businessPathwayId,
    pathwayOverrideReason: draft.pathwayOverrideReason,
    formulationRef: FORMULATION_ARTIFACT_KEY,
  };
  if (draft.businessPathwayId === 'B1_lean_canvas_nfx') locked.b1 = draft.b1;
  if (draft.businessPathwayId === 'B2_osterwalder_bmc') locked.b2 = draft.b2;
  if (draft.businessPathwayId === 'B3_sequoia_unit_econ') locked.b3 = draft.b3;
  if (draft.businessPathwayId === 'B4_yc_default_alive') locked.b4 = draft.b4;

  const parsed = stage52LeanCanvasSchema.safeParse(locked);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Business model lock failed validation', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: CANVAS_ARTIFACT_KEY,
    payload: { draft, locked: parsed.data },
  });

  await updateHypothesisCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'canvas',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked: parsed.data });
}
