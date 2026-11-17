import { createUserContent } from '@google/genai';
import { createGoogleGenAIClient } from '@/lib/founder-fit/parse/google-genai-client';
import { resolveExtractModel } from '@/lib/founder-fit/parse/gemini-quick-extract';
import {
  featureCandidateSchema,
  stage711BoundaryDraftSchema,
  userJourneySchema,
  type FeatureCandidate,
  type Stage711BoundaryDraft,
  type UserJourney,
} from '@/lib/mvp/artifacts/schemas';
import { recomputeFeatureCredits } from '@/lib/mvp/artifacts/schemas';
import {
  ensureMustHaveJourneyCoverage,
  normalizeJourneyAhaOutcomes,
  normalizeJourneyStepLabels,
} from '@/lib/mvp/journeys/coverage';
import { selectPathwayOrDefault } from '@/lib/mvp/pathways/select-default-pathway';
import { buildCrackChecks } from '@/lib/mvp/ruthless/crack-check';
import { z } from 'zod';
import { createStubMvpProvider } from './stub-provider';
import type { MvpScopingProvider, ProviderResult } from './types';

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

const BOUNDARY_PROMPT = `
You are a startup MVP scoping coach. Given Phase 4–6 evidence and an optional pathway,
return ONLY a JSON object for Stage711BoundaryDraft (no markdown fences):
{
  "processStep": "confirm_budget",
  "pathwayId": "S1|S2|S3|S4",
  "wedgeStatement": "",
  "verticalSliceStatement": "",
  "validatedLearningGoal": "",
  "creditBudget": 100,
  "buildCapDays": 45,
  "founderArchetype": "technical|domain|growth|serial|unknown",
  "personaGuardrailsApplied": [],
  "fourRisks": {
    "value": { "ok": true, "notes": "" },
    "usability": { "ok": true, "notes": "" },
    "feasibility": { "ok": true, "notes": "" },
    "viability": { "ok": true, "notes": "" }
  },
  "landingPromiseClaims": [{ "id", "claim", "sourceExpId?", "sourceCopyField?" }],
  "executiveMemoMarkdown": ""
}
Rules:
- Prefer pathway from context; default S1.
- Wedge must be one hair-on-fire job from landing promises / frictions.
- Do not invent CRE/LeasePulse features — stay domain-agnostic to the ingest.
- Keep creditBudget ≤ 100 and buildCapDays ≤ 45.
`.trim();

const CANDIDATES_PROMPT = `
You draft MVP feature candidates + user journeys for the selected scoping pathway.
Return ONLY JSON (no fences):
{
  "features": [{
    "featId": "FEAT-01",
    "name": "",
    "upstreamIds": [],
    "valueSummary": "",
    "effortDays": 1-20,
    "deliveryMode": "software|concierge|hybrid",
    "moscow": "must|should|could|wont",
    "pri": "P0|P1|P2",
    "sev": "Sev-1|Sev-2|Sev-3|Sev-4",
    // Prefer: P0+must = Must have; P1+should = Nice to have; P2+could = Backlog/Future
    "targetRelease": "v1.0|v1.1|v2.0",
    "journeyIds": [],
    "scopeSignal": "keep|challenge|cut",
    "riskScores": { "value":1-5,"usability":1-5,"feasibility":1-5,"viability":1-5 } // S4 only
  }],
  "journeys": [{
    "ujId": "UJ-01",
    "persona": "",
    "icpId": "",
    "buyingCenterRole": "",
    "trigger": "",
    "steps": [{ "stepId", "label", "featId?", "conciergeHandoff?" }],
    "ahaOutcome": ""
  }],
  "ratCoverage": [{ "ratId", "featIds": [] }] // S3 only
}
Rules:
- Estimate effortDays (builder days). Do not invent effortCredits.
- Landing-promise claims → Must-Have v1.0 P0/Sev-1 unless clearly deferred.
- Pathway S1 wedge-first; S2 journey-first; S3 RAT coverage; S4 include riskScores.
- Domain-agnostic from context only.

User journeys (quality is critical — do not dump feature names):
- Recommend 2 journeys (max 4), 5–7 steps each (hard max 10 steps / 4 journeys).
- A journey is a chronological happy path for ONE persona: trigger → actions → Aha!.
- step.label MUST be a short imperative user action (verb-first), e.g.
  "Upload last month's close package", "Review mismatch list", "Export audit-ready pack".
  Do NOT paste feature names, friction blurbs, landing-page copy, or truncated sentences as labels.
- step.featId links which feature enables that action (coverage), but the label stays a user action.
- One step ≈ one clear action. Do not invent steps that only restate the trigger pain.
- trigger = what starts the session (situation), not a metric.
- ahaOutcome = the product win the persona feels when the journey succeeds
  (e.g. "Audit pack ready with zero unexplained variances").
  NEVER put painted-door / Soft Launch metrics in ahaOutcome (no conversion %, visitor
  counts, pilot deposits, design-partner quotas — those belong in Phase 6, not journeys).
- CRITICAL coverage: every Must-Have (moscow=must, targetRelease=v1.0) MUST appear as
  featId on ≥1 step. Prefer spreading Must-Haves across 2 journeys rather than one
  laundry-list of feature names. Concierge/WoZ steps are fine when deliveryMode is
  concierge/hybrid — still write them as human actions ("Walk partner through first close").
`.trim();

const candidatesPayloadSchema = z.object({
  features: z.array(featureCandidateSchema).min(1),
  journeys: z.array(userJourneySchema).min(1).max(4),
  ratCoverage: z
    .array(z.object({ ratId: z.string(), featIds: z.array(z.string()) }))
    .optional(),
});

export function createGeminiMvpProvider(): MvpScopingProvider {
  const stub = createStubMvpProvider();

  return {
    async generateBoundary(input) {
      const pathwayId = selectPathwayOrDefault(input.pathwayId, input.ingest);
      const fallback = await stub.generateBoundary({ ...input, pathwayId });
      const ctx = JSON.stringify({
        pathwayId,
        ingest: {
          finalIcps: input.ingest.finalIcps,
          landingPromiseClaims: input.ingest.landingPromiseClaims,
          frictions: input.ingest.frictions,
          top3Rats: input.ingest.top3Rats,
          anxieties: input.ingest.anxieties,
          xyzNarrative: input.ingest.xyzNarrative,
          founderArchetype: input.ingest.founderArchetype,
          hasCrHighPass: input.ingest.hasCrHighPass,
        },
      });
      const result = await generateJson(BOUNDARY_PROMPT, ctx);
      if (!result) return fallback;
      const parsed = stage711BoundaryDraftSchema.safeParse({
        ...fallback.data,
        ...(result.json as object),
        pathwayId,
        landingPromiseClaims:
          (result.json as Stage711BoundaryDraft)?.landingPromiseClaims?.length
            ? (result.json as Stage711BoundaryDraft).landingPromiseClaims
            : input.ingest.landingPromiseClaims.slice(0, 6),
        crHighPassWarn: !input.ingest.hasCrHighPass,
      });
      if (!parsed.success) return fallback;
      return {
        data: parsed.data as Stage711BoundaryDraft,
        provider: `gemini:${result.model}`,
      };
    },

    async generateCandidates(input) {
      const fallback = await stub.generateCandidates(input);
      const ctx = JSON.stringify({
        pathwayId: input.boundary.pathwayId,
        boundary: input.boundary,
        ingest: {
          finalIcps: input.ingest.finalIcps,
          landingPromiseClaims: input.boundary.landingPromiseClaims,
          frictions: input.ingest.frictions,
          top3Rats: input.ingest.top3Rats,
          anxieties: input.ingest.anxieties,
          xyzNarrative: input.ingest.xyzNarrative,
        },
      });
      const result = await generateJson(CANDIDATES_PROMPT, ctx);
      if (!result) return fallback;
      const parsed = candidatesPayloadSchema.safeParse(result.json);
      if (!parsed.success) return fallback;
      const features = recomputeFeatureCredits(parsed.data.features as FeatureCandidate[]);
      const journeys = normalizeJourneyAhaOutcomes(
        normalizeJourneyStepLabels(
          features,
          ensureMustHaveJourneyCoverage(
            features,
            parsed.data.journeys as UserJourney[],
            {
              personaHint: input.ingest.finalIcps[0]?.segmentLabel || input.ingest.targetIcpHint,
              triggerHint: input.ingest.frictions[0]?.switchingTrigger,
              // Prefer product Aha!, not Phase 6 conversion metrics from xyzNarrative.
              ahaHint: 'Persona completes the core job and sees a clear, trustworthy result',
            },
          ),
        ),
      );
      const ratCoverage = parsed.data.ratCoverage?.map((row) => ({
        ratId: String(row.ratId || ''),
        featIds: Array.isArray(row.featIds) ? row.featIds.map(String) : [],
      }));
      return {
        data: {
          features,
          journeys,
          ratCoverage,
        },
        provider: `gemini:${result.model}`,
      };
    },

    async generateCrackChecks(input) {
      // Deterministic crack-check is preferred over LLM for gate reliability.
      return {
        data: buildCrackChecks(input),
        provider: 'gemini+deterministic-crack-check',
      };
    },

    async derivePrdMarkdown(input) {
      const fallback = await stub.derivePrdMarkdown(input);
      const ctx = JSON.stringify({
        pathwayId: input.boundary.pathwayId,
        releaseName: input.releaseName,
        wedge: input.boundary.wedgeStatement,
        features: input.features.filter((f) => f.moscow === 'must'),
        journeys: input.journeys,
        nfr: input.nfr,
        budget: {
          credits: input.boundary.creditBudget,
          days: input.boundary.buildCapDays,
        },
      });
      const result = await generateJson(
        'Write an MVP PRD as markdown only (no JSON). Include Overview, Must-Have features (Pri|Sev|days), Journeys, NFR/Telemetry, Non-goals. Keep under 800 words.',
        ctx,
      );
      if (!result || typeof result.json === 'object') {
        // Model may ignore "markdown only" and return JSON — fall back.
        try {
          const ai = createGoogleGenAIClient();
          const response = await ai.models.generateContent({
            model: resolveExtractModel(),
            contents: createUserContent([
              'Write an MVP PRD as markdown only (no JSON fences). Include Overview, Must-Have features with Pri|Sev|days, Journeys, NFR, Non-goals.',
              '\n\n--- CONTEXT ---\n',
              ctx,
            ]),
          });
          const md = response.text?.trim();
          if (md) return { data: stripJsonFence(md), provider: `gemini:${resolveExtractModel()}` };
        } catch {
          /* fall through */
        }
        return fallback;
      }
      return fallback;
    },
  };
}
