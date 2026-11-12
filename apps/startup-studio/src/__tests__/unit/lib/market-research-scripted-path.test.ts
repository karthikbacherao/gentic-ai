/**
 * Scripted Phase 3 path (M5.2): stub secondary → sufficiency auto-pass → Phase 3 master
 * with Validation unlock gateway. Pure engine path (no HTTP / DB).
 */
import { describe, expect, it } from 'vitest';
import { phase3MasterSchema } from '@/lib/market-research/artifacts/phase3-master-schema';
import {
  primaryLogLockedSchema,
  type PrimaryLogLocked,
} from '@/lib/market-research/artifacts/primary-log-schema';
import type { ResearchScopeLocked } from '@/lib/market-research/artifacts/scope-schema';
import { buildStubDossier } from '@/lib/market-research/research/stub-dossier';
import { buildSufficiencyDraft, sufficiencyGateReady } from '@/lib/market-research/sufficiency/generate-tasks';
import { assemblePhase3Master } from '@/lib/market-research/sizing/assemble-master';

const scope: ResearchScopeLocked = {
  status: 'COMPLETED & LOCKED',
  ingestedPhase1Ref: 'phase1',
  ingestedPhase2Ref: 'phase2',
  primaryHypothesisId: 'HYP-1',
  siblingHypothesisIds: [],
  ventureArchetype: 'bootstrapped',
  minTamThresholdUsd: 10_000_000,
  targetAcvFloorUsd: 12000,
  primaryMarketRegion: 'US',
  geography: { include: ['US'], exclude: [] },
  geoSourcePackId: 'us_census_v1',
  buyerPersona: { title: 'VP Ops' },
  runwayMonths: 18,
  validationBudgetUsd: 1500,
  impliedCacCeilingUsd: 3500,
  statusQuoWorkarounds: ['Agency'],
  fmfGaps: [],
  queuedQueries: [
    {
      id: 'q1',
      track: 'quantitative',
      module: 'macro_size_growth',
      queryText: 'macro',
      preferredSources: [],
      tierPriority: ['t4', 't3'],
    },
  ],
  researchScopeUnlocked: true,
  founderConfirmedAt: new Date().toISOString(),
};

describe('market research scripted path (Phase 2 → Phase 3 → Validation gateway)', () => {
  it('runs stub dossier → sufficiency auto-pass → lockable Phase 3 with Validation unlock', () => {
    // Stage 2 stub extract
    const dossier = buildStubDossier(scope);
    expect(dossier.researchJobIds).toEqual([]);
    expect((dossier.overallConfidencePct ?? 0) >= 70).toBe(true);

    // Stage 3 auto-pass
    const sufficiency = buildSufficiencyDraft({ dossier, scope });
    expect(sufficiency.tasks).toEqual([]);
    expect(sufficiencyGateReady(sufficiency).ok).toBe(true);

    const primaryLocked: PrimaryLogLocked = {
      status: 'COMPLETED & LOCKED',
      dossierRef: 'stage_2_secondary_intelligence_dossier',
      gate: {
        enteredBelowThreshold: false,
        thresholdPct: 70,
        confidenceBeforePct: sufficiency.confidenceBeforePct!,
        confidenceAfterPct: sufficiency.confidenceAfterPct!,
        unlockedSizing: true,
      },
      tasks: [],
      mergedVariableConfidence: sufficiency.mergedVariableConfidence,
      founderVerifiedAt: new Date().toISOString(),
    };
    expect(primaryLogLockedSchema.parse(primaryLocked).gate.unlockedSizing).toBe(true);

    // Stage 4 assemble + Validation gateway
    const master = assemblePhase3Master({
      scope,
      dossier: { ...dossier, researchJobIds: ['job_stub'] },
      primary: primaryLocked,
    });
    const parsed = phase3MasterSchema.parse(master);
    expect(parsed.phase4Gateway).toEqual(
      expect.objectContaining({
        status: 'UNLOCKED',
        nextPhase: 'validation',
      }),
    );
    expect(parsed.phase4Handoff.suggestedPhase4Work.length).toBeGreaterThan(0);
    expect(parsed.executiveVerdict.overallConfidencePct).toBeGreaterThanOrEqual(70);
  });
});
