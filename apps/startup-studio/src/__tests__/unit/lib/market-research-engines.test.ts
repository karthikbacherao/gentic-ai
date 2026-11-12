import { describe, expect, it } from 'vitest';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { scoreDossierConfidence } from '@/lib/market-research/confidence/score';
import { buildStubDossier } from '@/lib/market-research/research/stub-dossier';
import {
  buildSufficiencyDraft,
  mergeSufficiencyResults,
  sufficiencyGateReady,
} from '@/lib/market-research/sufficiency/generate-tasks';
import { buildAssumptionSliderBands } from '@/lib/market-research/sizing/assumption-bands';
import { assemblePhase3Master } from '@/lib/market-research/sizing/assemble-master';
import { reconcileDivergence } from '@/lib/market-research/sizing/divergence';
import { triangulateMarket } from '@/lib/market-research/sizing/triangulate';
import { valueCaptureBand, clampCaptureRatePct } from '@/lib/market-research/sizing/cac-capture';

function lockedScope(overrides?: Partial<ResearchScopeLocked>): ResearchScopeLocked {
  return {
    status: 'COMPLETED & LOCKED',
    ingestedPhase1Ref: 'p1',
    ingestedPhase2Ref: 'p2',
    primaryHypothesisId: 'HYP-1',
    siblingHypothesisIds: [],
    ventureArchetype: 'bootstrapped',
    minTamThresholdUsd: 10_000_000,
    targetAcvFloorUsd: 12_000,
    primaryMarketRegion: 'IN',
    geography: { include: ['IN'], exclude: [] },
    geoSourcePackId: 'in_msme_v1',
    buyerPersona: { title: 'Ops lead' },
    runwayMonths: 12,
    validationBudgetUsd: 1500,
    impliedCacCeilingUsd: 3000,
    statusQuoWorkarounds: ['Spreadsheets'],
    fmfGaps: [],
    queuedQueries: [
      {
        id: 'q1',
        track: 'quantitative',
        module: 'macro_size_growth',
        queryText: 'size',
        preferredSources: [],
        tierPriority: ['t4', 't3'],
      },
    ],
    researchScopeUnlocked: true,
    founderConfirmedAt: new Date().toISOString(),
    ...overrides,
  };
}

describe('market research confidence', () => {
  it('scores stub dossier without LLM confidence fields', () => {
    const scope = lockedScope();
    const dossier = buildStubDossier(scope);
    expect(dossier.overallConfidencePct).toBeGreaterThanOrEqual(70);
    expect(dossier.variableConfidence.length).toBe(6);
    const rescored = scoreDossierConfidence(dossier, {
      primaryMarketRegion: scope.primaryMarketRegion,
      targetAcvUsd: scope.targetAcvFloorUsd,
    });
    expect(rescored.overallConfidencePct).toBe(dossier.overallConfidencePct);
    expect(rescored.belowThreshold).toBe(false);
  });

  it('marks missing variables as INSUFFICIENT_PUBLIC_DATA', () => {
    const scored = scoreDossierConfidence(
      { researchJobIds: [], jtbdPainClusters: [], variableConfidence: [] },
      { primaryMarketRegion: 'US', targetAcvUsd: 10000 },
    );
    expect(scored.belowThreshold).toBe(true);
    expect(scored.insufficientKeys.length).toBeGreaterThan(0);
    expect(scored.variableConfidence.every((r) => r.scorePct === 0)).toBe(true);
  });
});

describe('market research sufficiency', () => {
  it('auto-passes when stub confidence is high', () => {
    const scope = lockedScope();
    const dossier = buildStubDossier(scope);
    const draft = buildSufficiencyDraft({ dossier, scope });
    expect(draft.tasks).toEqual([]);
    expect(sufficiencyGateReady(draft).ok).toBe(true);
  });

  it('creates account + spend tasks when confidence is thin', () => {
    const scope = lockedScope();
    const thin = {
      researchJobIds: ['job_1'],
      jtbdPainClusters: [],
      variableConfidence: [],
      overallConfidencePct: 20,
    };
    const draft = buildSufficiencyDraft({ dossier: thin, scope });
    expect(draft.tasks.length).toBeGreaterThanOrEqual(2);
    expect(draft.tasks.every((t) => (t.instruments || []).length >= 1)).toBe(true);
    expect(draft.tasks.some((t) => t.type === 'bottom_up_account_count')).toBe(true);
    expect(draft.tasks.some((t) => t.type === 'baseline_status_quo_spend')).toBe(true);
  });

  it('merges founder fills into confidence ≥ 70', () => {
    const scope = lockedScope();
    const thin = {
      researchJobIds: ['job_1'],
      jtbdPainClusters: [],
      variableConfidence: [],
      overallConfidencePct: 20,
    };
    let draft = buildSufficiencyDraft({ dossier: thin, scope });
    draft = {
      ...draft,
      tasks: draft.tasks.map((t) =>
        t.type === 'bottom_up_account_count'
          ? {
              ...t,
              status: 'done' as const,
              result: {
                attachmentRefs: ['upl_test'],
                verifiedTotalAccounts: 50000,
              },
            }
          : t.type === 'baseline_status_quo_spend'
            ? {
                ...t,
                status: 'done' as const,
                result: {
                  attachmentRefs: [],
                  statusQuoAnnualCostUsd: 18000,
                  spendMethodNotes: 'hours × loaded cost',
                },
              }
            : { ...t, status: 'skipped' as const },
      ),
    };
    const merged = mergeSufficiencyResults({ draft, dossier: thin, scope });
    expect(merged.confidenceAfterPct).toBeGreaterThanOrEqual(70);
    expect(sufficiencyGateReady(merged).ok).toBe(true);
  });
});

describe('market research sizing engines', () => {
  it('triggers divergence when Top-Down / Bottom-Up > 3×', () => {
    const d = reconcileDivergence({
      bottomUpTamBaseUsd: 10_000_000,
      topDownTamBaseUsd: 50_000_000,
    });
    expect(d.triggered).toBe(true);
    expect(d.ratio).toBeGreaterThan(3);
    expect(d.primaryStageGateMethod).toBe('bottom_up');
  });

  it('does not trigger divergence within 3×', () => {
    const d = reconcileDivergence({
      bottomUpTamBaseUsd: 20_000_000,
      topDownTamBaseUsd: 40_000_000,
    });
    expect(d.triggered).toBe(false);
    expect(d.primaryStageGateMethod).toBe('blended');
  });

  it('clamps capture rate by runway and CAC-anchors value share', () => {
    const short = clampCaptureRatePct({
      requestedPct: 5,
      runwayMonths: 6,
      validationBudgetUsd: 500,
      targetAcvUsd: 12000,
    });
    expect(short).toBeLessThanOrEqual(1.5);

    const band = valueCaptureBand({
      statusQuoSavingsUsd: 20000,
      impliedCacCeilingUsd: 3000,
      targetAcvUsd: 12000,
    });
    expect(band.min).toBeLessThan(band.max);
    expect(band.default).toBeGreaterThanOrEqual(band.min);
    expect(band.default).toBeLessThanOrEqual(band.max);
  });

  it('triangulates three methods and assembles a lockable master', () => {
    const scope = lockedScope({ ventureArchetype: 'bootstrapped' });
    const dossier = buildStubDossier(scope);
    const methods = triangulateMarket({ scope, dossier, primary: null });
    expect(methods.map((m) => m.methodology)).toEqual([
      'bottom_up',
      'top_down',
      'value_theory',
    ]);

    const bands = buildAssumptionSliderBands({ scope, dossier, primary: null });
    expect(bands).toHaveLength(3);

    const master = assemblePhase3Master({
      scope,
      dossier,
      primary: {
        tasks: [],
        mergedVariableConfidence: dossier.variableConfidence,
        confidenceBeforePct: dossier.overallConfidencePct,
        confidenceAfterPct: dossier.overallConfidencePct,
      },
      captureRatePct: bands.find((b) => b.key === 'capture_rate_pct')!.default,
      valueCaptureSharePct:
        bands.find((b) => b.key === 'value_capture_share_pct')!.default / 100,
      targetAcvUsd: bands.find((b) => b.key === 'target_acv_usd')!.default,
    });

    expect(master.status).toBe('COMPLETED & LOCKED');
    expect(master.phase4Gateway.status).toBe('UNLOCKED');
    expect(master.decisionMatrix).toHaveLength(4);
    expect(master.displayTable.tam.baseUsd).toBeGreaterThan(0);
    expect(master.executiveVerdict.stageGate.recommendation).toMatch(/go|no_go|pivot/);
  });

  it('venture-scale audit pivots on thin TAM', () => {
    const scope = lockedScope({
      ventureArchetype: 'venture_scale',
      targetAcvFloorUsd: 1000,
    });
    const dossier = {
      ...buildStubDossier(scope),
      quantitative: {
        ...buildStubDossier(scope).quantitative,
        accountDemographics: {
          totalAccounts: 1000,
          byCompanySize: [{ tier: 'SMB', count: 1000 }],
          citations: buildStubDossier(scope).quantitative?.accountDemographics?.citations || [],
        },
        macroSize: {
          baselineYear: 2026,
          baselineValueUsd: 5_000_000,
          forecastYear: 2031,
          forecastValueUsd: 8_000_000,
          cagrPct: 10,
          regionalSplit: [],
          citations: [],
        },
      },
    };
    const master = assemblePhase3Master({ scope, dossier, primary: null });
    // 1000 accounts × $1000 = $1M TAM → pivot for venture
    expect(master.executiveVerdict.stageGate.recommendation).toBe('pivot');
  });
});
