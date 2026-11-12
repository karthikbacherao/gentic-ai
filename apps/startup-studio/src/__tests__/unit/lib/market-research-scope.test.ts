import { describe, expect, it } from 'vitest';
import { ingestMarketResearchScope } from '@/lib/market-research/ingest/phase1-phase2-ingest';
import { researchScopeLockedSchema } from '@/lib/market-research/artifacts/scope-schema';

describe('market research scope ingest', () => {
  it('builds India geo pack + queued queries from Phase 1/2 inputs', () => {
    const { draft, phase1Ref, phase2Ref } = ingestMarketResearchScope({
      ventureArchetype: 'bootstrapped_cashflow',
      primaryMarketRegion: 'IN',
      runwayMonths: 9,
      validationBudgetBand: '500_2500',
      acvFloorUsd: 10000,
      buyerClassLabel: 'Mid-market',
      industryLabel: 'PropTech',
      fmfGaps: ['gtm'],
      hypotheses: [
        {
          id: 'HYP-1',
          title: 'Ops reconciliation',
          targetIcp: 'Ops leads',
          estimatedAcvUsd: 12000,
          statusQuo: 'Spreadsheets',
          quantifiedPain: '6 hrs/week',
        },
        {
          id: 'HYP-2',
          title: 'Vendor onboarding',
          targetIcp: 'Procurement',
          estimatedAcvUsd: 8000,
        },
      ],
    });

    expect(phase1Ref).toBeTruthy();
    expect(phase2Ref).toBeTruthy();
    expect(draft.primaryMarketRegion).toBe('IN');
    expect(draft.geoSourcePackId).toBe('in_msme_v1');
    expect(draft.ventureArchetype).toBe('bootstrapped');
    expect(draft.primaryHypothesisId).toBe('HYP-1');
    expect(draft.siblingHypothesisIds).toEqual(['HYP-2']);
    expect(draft.targetAcvFloorUsd).toBe(12000);
    expect(draft.validationBudgetUsd).toBe(1500);
    expect(draft.queuedQueries?.length).toBe(6);
    expect(draft.queuedQueries?.[0]?.tierPriority[0]).toBe('t4');

    const locked = researchScopeLockedSchema.parse({
      status: 'COMPLETED & LOCKED',
      ingestedPhase1Ref: phase1Ref,
      ingestedPhase2Ref: phase2Ref,
      primaryHypothesisId: draft.primaryHypothesisId!,
      siblingHypothesisIds: draft.siblingHypothesisIds || [],
      ventureArchetype: draft.ventureArchetype!,
      minTamThresholdUsd: draft.minTamThresholdUsd!,
      targetAcvFloorUsd: draft.targetAcvFloorUsd!,
      primaryMarketRegion: draft.primaryMarketRegion!,
      geography: draft.geography!,
      geoSourcePackId: draft.geoSourcePackId!,
      buyerPersona: { title: draft.buyerPersona!.title! },
      runwayMonths: draft.runwayMonths!,
      validationBudgetUsd: draft.validationBudgetUsd!,
      impliedCacCeilingUsd: draft.impliedCacCeilingUsd,
      statusQuoWorkarounds: draft.statusQuoWorkarounds || [],
      painSeverityNotes: draft.painSeverityNotes,
      fmfGaps: draft.fmfGaps || [],
      queuedQueries: draft.queuedQueries!,
      researchScopeUnlocked: true,
      founderConfirmedAt: new Date().toISOString(),
    });
    expect(locked.researchScopeUnlocked).toBe(true);
  });
});
