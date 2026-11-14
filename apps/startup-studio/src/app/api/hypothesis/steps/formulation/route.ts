import { NextRequest, NextResponse } from 'next/server';
import { getLatestArtifact, lockArtifact, upsertDraftArtifact } from '@/lib/founder-fit/artifacts/store';
import { updateHypothesisCursor } from '@/lib/founder-fit/progress';
import {
  emptyFormulationDraft,
  FORMULATION_ARTIFACT_KEY,
  formulationDraftSchema,
  stage51FormulationSchema,
  validateFormulationForLock,
  type FormulationDraft,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  hypothesisPathwayIdSchema,
  isHypothesisPathwayAllowed,
  type HypothesisPathwayId,
} from '@/lib/hypothesis/artifacts/pathways';
import { loadPhase4Ingest } from '@/lib/hypothesis/ingest/phase4-ingest';
import { selectHypothesisPathway } from '@/lib/hypothesis/pathways/select-hypothesis-pathway';
import {
  prereqJson,
  requireFormulationWritable,
} from '@/lib/hypothesis/prerequisites';
import { resolveHypothesisProvider } from '@/lib/hypothesis/provider/resolve-provider';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function unwrapDraft(
  artifact: Awaited<ReturnType<typeof getLatestArtifact>>,
): FormulationDraft {
  if (!artifact) return emptyFormulationDraft();
  const payload = artifact.payload as { draft?: FormulationDraft; locked?: FormulationDraft };
  if (payload?.locked) return { ...emptyFormulationDraft(), ...payload.locked };
  if (payload?.draft) return { ...emptyFormulationDraft(), ...payload.draft };
  return { ...emptyFormulationDraft(), ...(payload as FormulationDraft) };
}

function parsePathwayParam(raw: string | null): HypothesisPathwayId | undefined {
  if (!raw) return undefined;
  const parsed = hypothesisPathwayIdSchema.safeParse(raw);
  return parsed.success ? parsed.data : undefined;
}

/** Generate formulation draft from Phase 4. Pass `?pathway=` to honor UI selection. */
export async function GET(request: NextRequest) {
  const gate = await requireFormulationWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const ingest = await loadPhase4Ingest(user.tenantId, user.userId);
  if (!ingest.phase4Locked) {
    return NextResponse.json({ error: 'Phase 4 must be locked' }, { status: 403 });
  }

  const requestedRaw = request.nextUrl.searchParams.get('pathway');
  if (requestedRaw && !parsePathwayParam(requestedRaw)) {
    return NextResponse.json({ error: `Unknown pathway: ${requestedRaw}` }, { status: 400 });
  }
  const requested = parsePathwayParam(requestedRaw);
  if (requested && !isHypothesisPathwayAllowed(requested, { track: ingest.founderTrack })) {
    return NextResponse.json(
      { error: 'Pathway A4 is disqualified on the bootstrapped track' },
      { status: 400 },
    );
  }

  const selection = selectHypothesisPathway({
    track: ingest.founderTrack,
    override: requested,
    overrideReason: requested ? 'Founder selected pathway in questionnaire' : undefined,
  });

  const provider = resolveHypothesisProvider();
  const result = await provider.generateFormulation({
    ingest,
    pathway: selection.selected,
  });

  if (requested && requested === selection.selected && requested !== selection.recommended) {
    result.data.pathwayOverrideReason =
      result.data.pathwayOverrideReason || 'Founder selected pathway in questionnaire';
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: FORMULATION_ARTIFACT_KEY,
    payload: { draft: result.data },
  });

  await updateHypothesisCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'formulation',
    currentScreen: 'form',
  });

  return NextResponse.json({
    draft: result.data,
    providerId: result.providerId,
    model: result.model,
    pathwaySelection: selection,
  });
}

/** Save formulation draft */
export async function PUT(request: NextRequest) {
  const gate = await requireFormulationWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json()) as { draft?: unknown };
  const parsed = formulationDraftSchema.safeParse(body.draft ?? body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid formulation draft', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  if (!isHypothesisPathwayAllowed(parsed.data.hypothesisPathwayId)) {
    return NextResponse.json(
      { error: 'Pathway A4 is disqualified on the bootstrapped track' },
      { status: 400 },
    );
  }

  await upsertDraftArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: FORMULATION_ARTIFACT_KEY,
    payload: { draft: parsed.data },
  });

  await updateHypothesisCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'formulation',
    currentScreen: 'form',
  });

  return NextResponse.json({ draft: parsed.data });
}

/** Lock Stage 5.1 */
export async function POST(request: NextRequest) {
  const gate = await requireFormulationWritable();
  if (!gate.ok) return prereqJson(gate.failure);
  const user = gate.user;

  const body = (await request.json().catch(() => ({}))) as { draft?: unknown };
  const existing = await getLatestArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    artifactKey: FORMULATION_ARTIFACT_KEY,
  });
  const draft = body.draft
    ? formulationDraftSchema.parse(body.draft)
    : unwrapDraft(existing);

  const error = validateFormulationForLock(draft);
  if (error) return NextResponse.json({ error }, { status: 400 });

  const ingest = await loadPhase4Ingest(user.tenantId, user.userId);
  const guardrails = ingest.guardrails;
  if (guardrails.length) {
    const ack = new Set(draft.phase4GuardrailsAcknowledged);
    const missing = guardrails.filter((g) => !ack.has(g));
    if (missing.length) {
      return NextResponse.json(
        { error: `Acknowledge Phase 4 guardrails: ${missing.join('; ')}` },
        { status: 400 },
      );
    }
  }

  const locked = {
    status: 'COMPLETED & LOCKED' as const,
    schemaVersion: '5.1.0' as const,
    hypothesisPathwayId: draft.hypothesisPathwayId,
    pathwayOverrideReason: draft.pathwayOverrideReason,
    painFeatureMatrix: draft.painFeatureMatrix,
    phase4GuardrailsAcknowledged: draft.phase4GuardrailsAcknowledged,
    a1: draft.a1,
    a2: draft.a2,
    a3: draft.a3,
    executiveMemoMarkdown: undefined,
  };

  const parsed = stage51FormulationSchema.safeParse(locked);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Formulation lock failed validation', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  await lockArtifact({
    tenantId: user.tenantId,
    userId: user.userId,
    stageId: 'hypothesis',
    artifactKey: FORMULATION_ARTIFACT_KEY,
    payload: { draft, locked: parsed.data },
  });

  await updateHypothesisCursor({
    tenantId: user.tenantId,
    userId: user.userId,
    currentStep: 'formulation',
    currentScreen: 'report',
  });

  return NextResponse.json({ locked: parsed.data });
}
