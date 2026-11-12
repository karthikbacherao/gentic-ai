import { createUserContent } from '@google/genai';
import { z } from 'zod';
import { canUseGemini, createGoogleGenAIClient } from '@/lib/founder-fit/parse/google-genai-client';
import { resolveExtractModel } from '@/lib/founder-fit/parse/gemini-quick-extract';
import { stripJsonFence } from '@/lib/ideation/research/extract-ideas-llm';
import type { ResearchReport } from '@/lib/ideation/research/types';
import type { DossierDraft } from '@/lib/market-research/artifacts/dossier-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { scoreDossierConfidence } from '@/lib/market-research/confidence/score';
import { buildStubDossier } from '@/lib/market-research/research/stub-dossier';

const MAX_REPORT_CHARS = 80_000;

const extractCitationSchema = z.object({
  institution: z.string().min(1),
  title: z.string().min(1),
  year: z.number().int().optional().nullable(),
  url: z.string().optional().nullable(),
  tier: z.enum(['t1', 't2', 't3', 't4']).default('t3'),
  usage: z.enum(['sizing', 'qualitative_trend', 'sentiment_only']).default('sizing'),
});

const extractDossierJsonSchema = z.object({
  quantitative: z
    .object({
      macroSize: z
        .object({
          baselineYear: z.number().int(),
          baselineValueUsd: z.number().optional().nullable(),
          forecastYear: z.number().int(),
          forecastValueUsd: z.number().optional().nullable(),
          cagrPct: z.number().optional().nullable(),
          regionalSplit: z
            .array(
              z.object({
                region: z.string(),
                sharePct: z.number(),
                valueUsd: z.number().optional().nullable(),
              }),
            )
            .optional()
            .default([]),
          citations: z.array(extractCitationSchema).default([]),
        })
        .optional(),
      accountDemographics: z
        .object({
          totalAccounts: z.number().int().optional().nullable(),
          byCompanySize: z
            .array(z.object({ tier: z.string(), count: z.number().int() }))
            .optional()
            .default([]),
          citations: z.array(extractCitationSchema).default([]),
        })
        .optional(),
      budgetPricing: z
        .object({
          incumbentAcvUsd: z.number().optional().nullable(),
          spendPerEmployeeUsd: z.number().optional().nullable(),
          statusQuoAnnualCostUsd: z.number().optional().nullable(),
          citations: z.array(extractCitationSchema).default([]),
        })
        .optional(),
    })
    .optional(),
  qualitative: z
    .object({
      analystPredictions: z
        .array(
          z.object({
            statement: z.string(),
            horizonYear: z.number().int().optional().nullable(),
            citations: z.array(extractCitationSchema).default([]),
          }),
        )
        .default([]),
      portersFiveForces: z
        .array(
          z.object({
            force: z.enum([
              'competitive_rivalry',
              'buyer_power',
              'supplier_power',
              'threat_of_substitutes',
              'threat_of_new_entrants',
            ]),
            score1to5: z.number().min(1).max(5),
            evidence: z.string(),
          }),
        )
        .optional(),
      competitiveLandscape: z
        .array(
          z.object({
            name: z.string(),
            type: z.enum(['direct', 'indirect', 'workaround']),
            pricingNotes: z.string().optional().nullable(),
            coreStrength: z.string().optional().nullable(),
            customerFriction: z.string().optional().nullable(),
          }),
        )
        .default([]),
      jtbdSwitchingNotes: z.string().optional().nullable(),
      pestelNotes: z.string().optional().nullable(),
    })
    .optional(),
  jtbdPainClusters: z
    .array(
      z.object({
        theme: z.string(),
        evidence: z.string(),
        citations: z.array(extractCitationSchema).default([]),
      }),
    )
    .default([]),
  executiveMemoMarkdown: z.string().optional().nullable(),
});

const EXTRACT_PROMPT = `
Extract a structured market research dossier from the report.
Return ONLY JSON matching:
{
  "quantitative": {
    "macroSize": { "baselineYear": 2026, "baselineValueUsd": 0, "forecastYear": 2031, "forecastValueUsd": 0, "cagrPct": 0, "regionalSplit": [], "citations": [] },
    "accountDemographics": { "totalAccounts": 0, "byCompanySize": [], "citations": [] },
    "budgetPricing": { "incumbentAcvUsd": 0, "spendPerEmployeeUsd": 0, "statusQuoAnnualCostUsd": 0, "citations": [] }
  },
  "qualitative": {
    "analystPredictions": [],
    "portersFiveForces": [],
    "competitiveLandscape": [],
    "jtbdSwitchingNotes": "",
    "pestelNotes": ""
  },
  "jtbdPainClusters": [],
  "executiveMemoMarkdown": ""
}
Rules:
- Do not invent URLs or numbers. Omit unknowns.
- Citations need institution, title, url when available, tier t1-t4, usage sizing|qualitative_trend|sentiment_only.
- G2/Reddit/Capterra citations MUST use usage=sentiment_only and only appear under jtbdPainClusters.
- Do NOT include a confidence percentage.
`.trim();

function normalizeCitations(
  rows: z.infer<typeof extractCitationSchema>[],
  reportUrls: Set<string>,
) {
  return rows
    .map((c) => {
      const url = c.url?.trim() || undefined;
      const grounded = Boolean(url && (/^https?:\/\//i.test(url) && (reportUrls.has(url) || reportUrls.size === 0)));
      // MVP: if reportUrls empty, accept http(s) URLs from extract as grounded (extract is post-process).
      const ok =
        Boolean(url && /^https?:\/\//i.test(url)) &&
        (reportUrls.size === 0 || reportUrls.has(url!) || grounded);
      return {
        institution: c.institution,
        title: c.title,
        year: c.year ?? undefined,
        url,
        tier: c.tier,
        grounded: Boolean(ok),
        usage: c.usage,
      };
    })
    .filter((c) => c.institution && c.title);
}

function collectReportUrls(report: ResearchReport): Set<string> {
  const urls = new Set<string>();
  for (const c of report.citations || []) {
    if (c.url) urls.add(c.url.replace(/[),.;]+$/g, ''));
  }
  const matches = report.markdown?.match(/https?:\/\/[^\s)\]]+/g) || [];
  for (const m of matches) urls.add(m.replace(/[),.;]+$/g, ''));
  return urls;
}

export type ExtractDossierResult = {
  dossier: DossierDraft;
  method: 'llm' | 'stub';
  model: string | null;
  error?: string;
};

export async function extractDossierFromReport(
  report: ResearchReport,
  scope: ResearchScopeLocked,
  options?: { forceStub?: boolean },
): Promise<ExtractDossierResult> {
  if (options?.forceStub || !canUseGemini() || !report.markdown?.trim()) {
    return {
      dossier: buildStubDossier(scope),
      method: 'stub',
      model: null,
      error: !report.markdown?.trim()
        ? 'Empty report'
        : !canUseGemini()
          ? 'Gemini unavailable'
          : undefined,
    };
  }

  const model =
    process.env.LAUNCHOS_MARKET_RESEARCH_EXTRACT_MODEL?.trim() || resolveExtractModel();
  const reportUrls = collectReportUrls(report);
  const markdown =
    report.markdown.length > MAX_REPORT_CHARS
      ? `${report.markdown.slice(0, MAX_REPORT_CHARS)}\n\n[truncated]`
      : report.markdown;

  try {
    const ai = createGoogleGenAIClient();
    const response = await ai.models.generateContent({
      model,
      contents: createUserContent([EXTRACT_PROMPT, `\n\n--- REPORT ---\n${markdown}`]),
      config: { responseMimeType: 'application/json', temperature: 0.1 },
    });
    const raw = response.text?.trim();
    if (!raw) {
      return {
        dossier: buildStubDossier(scope),
        method: 'stub',
        model,
        error: 'Empty extract response',
      };
    }
    const json = extractDossierJsonSchema.parse(JSON.parse(stripJsonFence(raw)));
    const mapCites = (rows: z.infer<typeof extractCitationSchema>[] = []) =>
      normalizeCitations(rows, reportUrls);

    const draft: DossierDraft = {
      researchJobIds: [],
      quantitative: {
        macroSize: json.quantitative?.macroSize
          ? {
              baselineYear: json.quantitative.macroSize.baselineYear,
              baselineValueUsd: json.quantitative.macroSize.baselineValueUsd ?? undefined,
              forecastYear: json.quantitative.macroSize.forecastYear,
              forecastValueUsd: json.quantitative.macroSize.forecastValueUsd ?? undefined,
              cagrPct: json.quantitative.macroSize.cagrPct ?? undefined,
              regionalSplit: (json.quantitative.macroSize.regionalSplit || []).map((r) => ({
                region: r.region,
                sharePct: r.sharePct,
                valueUsd: r.valueUsd ?? undefined,
              })),
              citations: mapCites(json.quantitative.macroSize.citations),
            }
          : undefined,
        accountDemographics: json.quantitative?.accountDemographics
          ? {
              totalAccounts: json.quantitative.accountDemographics.totalAccounts ?? undefined,
              byCompanySize: json.quantitative.accountDemographics.byCompanySize || [],
              citations: mapCites(json.quantitative.accountDemographics.citations),
            }
          : undefined,
        budgetPricing: json.quantitative?.budgetPricing
          ? {
              incumbentAcvUsd: json.quantitative.budgetPricing.incumbentAcvUsd ?? undefined,
              spendPerEmployeeUsd: json.quantitative.budgetPricing.spendPerEmployeeUsd ?? undefined,
              statusQuoAnnualCostUsd:
                json.quantitative.budgetPricing.statusQuoAnnualCostUsd ?? undefined,
              citations: mapCites(json.quantitative.budgetPricing.citations),
            }
          : undefined,
      },
      qualitative: {
        analystPredictions: (json.qualitative?.analystPredictions || []).map((p) => ({
          statement: p.statement,
          horizonYear: p.horizonYear ?? undefined,
          citations: mapCites(p.citations),
        })),
        portersFiveForces: (json.qualitative?.portersFiveForces || []).map((f) => ({
          force: f.force,
          score1to5: f.score1to5,
          evidence: f.evidence,
          citations: [],
        })),
        competitiveLandscape: (json.qualitative?.competitiveLandscape || []).map((c) => ({
          name: c.name,
          type: c.type,
          pricingNotes: c.pricingNotes ?? undefined,
          coreStrength: c.coreStrength ?? undefined,
          customerFriction: c.customerFriction ?? undefined,
          citations: [],
        })),
        jtbdSwitchingNotes: json.qualitative?.jtbdSwitchingNotes ?? undefined,
        pestelNotes: json.qualitative?.pestelNotes ?? undefined,
      },
      jtbdPainClusters: (json.jtbdPainClusters || []).map((c) => ({
        theme: c.theme,
        evidence: c.evidence,
        citations: mapCites(c.citations).map((x) => ({ ...x, usage: 'sentiment_only' as const })),
      })),
      variableConfidence: [],
      executiveMemoMarkdown: json.executiveMemoMarkdown ?? undefined,
    };

    const scored = scoreDossierConfidence(draft, {
      primaryMarketRegion: scope.primaryMarketRegion,
      targetAcvUsd: scope.targetAcvFloorUsd,
    });
    return {
      dossier: {
        ...draft,
        variableConfidence: scored.variableConfidence,
        overallConfidencePct: scored.overallConfidencePct,
      },
      method: 'llm',
      model,
    };
  } catch (error) {
    return {
      dossier: buildStubDossier(scope),
      method: 'stub',
      model,
      error: error instanceof Error ? error.message : 'Extract failed',
    };
  }
}
