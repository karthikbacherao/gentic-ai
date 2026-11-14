import { createUserContent } from '@google/genai';
import { createGoogleGenAIClient } from '@/lib/founder-fit/parse/google-genai-client';
import { resolveExtractModel } from '@/lib/founder-fit/parse/gemini-quick-extract';
import {
  formulationDraftSchema,
  type FormulationDraft,
} from '@/lib/hypothesis/artifacts/formulation-schema';
import {
  leanCanvasDraftSchema,
  type LeanCanvasDraft,
} from '@/lib/hypothesis/artifacts/lean-canvas-schema';
import { ratAssumptionSchema, type RatAssumption } from '@/lib/hypothesis/artifacts/rat-schema';
import { z } from 'zod';
import {
  stubExtractRats,
  stubGenerateCanvas,
  stubGenerateFormulation,
} from './stub-provider';
import type {
  CanvasGenerateInput,
  FormulationGenerateInput,
  HypothesisGenerationProvider,
  ProviderResult,
  RatExtractInput,
} from './types';

function stripJsonFence(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

async function generateJson(prompt: string, context: string): Promise<{
  json: unknown;
  model: string;
} | null> {
  const model = resolveExtractModel();
  try {
    const ai = createGoogleGenAIClient();
    const response = await ai.models.generateContent({
      model,
      contents: createUserContent([prompt, '\n\n--- CONTEXT ---\n', context]),
    });
    const raw = response.text?.trim();
    if (!raw) return null;
    return { json: JSON.parse(stripJsonFence(raw)) as unknown, model };
  } catch {
    return null;
  }
}

const FORMULATION_PROMPT = `
You are a startup methodology coach. Given Phase 4 validation evidence and a selected hypothesis pathway,
return ONLY a JSON object matching this FormulationDraft shape (no markdown fences):
{
  "hypothesisPathwayId": "A1_strategyzer_xyz|A2_yc_hair_on_fire|A3_hbs_switching",
  "painFeatureMatrix": [{ "frictionId", "frictionLabel", "kind":"friction|anxiety", "quantifiedStatusQuo", "mvpReliever", "featureId", "v2Exclusion" }],
  "phase4GuardrailsAcknowledged": [],
  "a1": { "masterHypothesis": {...}, "variants": [...] } | omit,
  "a2": { "bottleneck", "statusQuoBaseline", "tenXTarget", "ahaMoment", "speedOrCostMultiple", "wedgeFeatureId" } | omit,
  "a3": { "push", "pull", "anxiety", "habit", "switchingNarrative", "primaryRelieverFeatureId" } | omit
}
Rules:
- Strategyzer VPC 1:1: each top friction AND critical adoption anxiety gets its own row (3–5 rows).
- Fill ONLY the form object for the requested pathway (a1, a2, or a3).
- Use evidence from context; do not invent market numbers not present.
- featureIds like FEAT-01, FEAT-02…
`.trim();

const CANVAS_PROMPT = `
You are a startup methodology coach. Given locked formulation + Phase 4 evidence and a business pathway,
return ONLY a JSON LeanCanvasDraft (no fences):
{
  "businessPathwayId": "B1_lean_canvas_nfx|B2_osterwalder_bmc|B3_sequoia_unit_econ|B4_yc_default_alive",
  "b1": { "blocks": [{ "key", "title", "teaserBullets", "bodyMarkdown", "evidenceRefs" }], "moats": { "immediate":[], "longRun":[] } } | omit,
  "b2": { "keyPartners", "keyActivities", "keyResources", "valuePropositions", "customerRelationships", "channels", "customerSegments", "costStructure", "revenueStreams" } | omit,
  "b3": { "tamNarrative", "ndrTargetPercent", "cacPaybackMonths", "grossMarginTargetPercent", "pathTo100mArr", "year1SomArrUsd" } | omit,
  "b4": { "monthlyBurnUsd", "wowGrowthPercent", "monthsToRamen", "personalRunwayMonths", "ramenRevenueTargetUsd", "notes" } | omit
}
For B1, include all 9 Maurya keys: problem, solution, uniqueValueProposition, unfairAdvantage, customerSegments, keyMetrics, channels, costStructure, revenueStreams.
`.trim();

const RAT_PROMPT = `
You extract Riskiest Assumption Tests from a locked hypothesis + business model.
Return ONLY a JSON array of assumptions:
[{
  "id": "RAT-SOL-01 or RAT-PRC-01",
  "category": "solution|pricing",
  "statement": "",
  "riskLevel": "CRITICAL|HIGH|MEDIUM|LOW",
  "whyItMatters": "",
  "sourceBlock": "problem|solution|revenueStreams|...",
  "impactIfWrong": 1-5,
  "evidenceStrength": 1-5,
  "riskScore": number,
  "phase6Experiment": "",
  "passFailCriterion": "",
  "suggestedPhase6Instrument": "smoke_landing|fake_door|concierge|pricing_cta|waitlist|wizard_of_oz|benchmark"
}]
Include both solution and pricing risks. At least 4 items. riskScore = impactIfWrong * (6 - evidenceStrength).
`.trim();

export const geminiHypothesisProvider: HypothesisGenerationProvider = {
  id: 'gemini',

  async generateFormulation(
    input: FormulationGenerateInput,
  ): Promise<ProviderResult<FormulationDraft>> {
    const fallback = stubGenerateFormulation(input);
    const ctx = JSON.stringify({
      pathway: input.pathway,
      ingest: input.ingest,
    });
    const result = await generateJson(FORMULATION_PROMPT, ctx);
    if (!result) return fallback;
    const parsed = formulationDraftSchema.safeParse({
      ...fallback.data,
      ...(result.json as object),
      hypothesisPathwayId: input.pathway,
    });
    if (!parsed.success) return fallback;
    return { data: parsed.data, providerId: 'gemini', model: result.model };
  },

  async generateLeanCanvas(
    input: CanvasGenerateInput,
  ): Promise<ProviderResult<LeanCanvasDraft>> {
    const fallback = stubGenerateCanvas(input);
    const ctx = JSON.stringify({
      pathway: input.pathway,
      ingest: input.ingest,
      formulation: input.formulation,
    });
    const result = await generateJson(CANVAS_PROMPT, ctx);
    if (!result) return fallback;
    const parsed = leanCanvasDraftSchema.safeParse({
      ...fallback.data,
      ...(result.json as object),
      businessPathwayId: input.pathway,
    });
    if (!parsed.success) return fallback;
    return { data: parsed.data, providerId: 'gemini', model: result.model };
  },

  async extractRats(input: RatExtractInput): Promise<ProviderResult<RatAssumption[]>> {
    const fallback = stubExtractRats(input);
    const ctx = JSON.stringify({
      ingest: input.ingest,
      formulation: input.formulation,
      canvas: input.canvas,
    });
    const result = await generateJson(RAT_PROMPT, ctx);
    if (!result) return fallback;
    const arr = z.array(ratAssumptionSchema).safeParse(result.json);
    if (!arr.success || arr.data.length < 3) return fallback;
    return { data: arr.data, providerId: 'gemini', model: result.model };
  },
};
