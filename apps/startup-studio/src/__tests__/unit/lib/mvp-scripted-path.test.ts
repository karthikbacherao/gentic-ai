/**
 * Scripted Phase 7.1 S1 path (pure lib): boundary → candidates → ruthless → PRD lock gates.
 */
import { describe, expect, it } from 'vitest';
import {
  emptyStage711Draft,
  emptyStage713Draft,
  recomputeFeatureCredits,
  recomputeScopeMeter,
  validatePrdForLock,
  validateStage711ForLock,
  validateStage712ForLock,
  validateStage713ForLock,
  type PrdDraft,
} from '@/lib/mvp/artifacts/schemas';
import type { Phase67IngestPack } from '@/lib/mvp/ingest/phase6-ingest';
import { selectDefaultPathway } from '@/lib/mvp/pathways/select-default-pathway';
import { createStubMvpProvider } from '@/lib/mvp/provider/stub-provider';

const ingest: Phase67IngestPack = {
  phase4Locked: true,
  phase5Locked: true,
  phase6Locked: true,
  phase7GatewayUnlocked: true,
  beachheads: [
    {
      segmentId: 'BH-1',
      name: 'Builders',
      painConfirmationPercent: 72,
      quantifiedStatusQuoLoss: '$10k tarpit',
      pilotOptInCount: 3,
    },
  ],
  frictions: [
    {
      id: 'F1',
      title: 'Manual rework',
      detail: 'Hours lost weekly',
      switchingTrigger: 'Missed deadline',
    },
  ],
  alternatives: [],
  fourForces: { push: '', pull: '', anxiety: 'Trust citations', habit: '' },
  guardrails: [],
  designPartnerWarmPoolSize: 3,
  founderTrack: 'bootstrapped',
  top3Rats: [
    {
      id: 'RAT-SOL-01',
      statement: 'Citations reduce anxiety',
      instrument: 'smoke_landing',
      category: 'solution',
    },
  ],
  industryHint: 'DevTools',
  geoHint: 'Global tech hubs',
  finalIcps: [
    {
      icpId: 'ICP-01A.1',
      segmentLabel: 'Builders',
      oneLineStrictDefinition: 'First-time builders with verified status-quo spend',
      buyingCenterRole: 'EB: Founder',
    },
    {
      icpId: 'ICP-01B.1',
      segmentLabel: 'Operators',
      buyingCenterRole: 'User: Ops lead',
    },
  ],
  landingPromiseClaims: [
    {
      id: 'landing:EXP-1:hero',
      claim: 'Stop losing time to manual rework',
      sourceExpId: 'EXP-1',
      sourceCopyField: 'hero',
    },
  ],
  funnelSummary: [
    {
      expId: 'EXP-1',
      visitors: 120,
      signupRate: 0.12,
      crHigh: 0.08,
      sampleMet: true,
      verdict: 'pass',
    },
  ],
  hasCrHighPass: true,
  founderArchetype: 'technical',
  anxieties: ['Trust citations'],
  xyzNarrative: 'At least 12% of beachhead visitors join waitlist',
  targetIcpHint: 'Builders',
  quantifiedPainHint: '10 hrs/week',
};

describe('mvp S1 scripted path', () => {
  it('defaults to S1 and locks through PRD within budget', async () => {
    expect(selectDefaultPathway(ingest)).toBe('S1');
    const provider = createStubMvpProvider();

    const boundary = (await provider.generateBoundary({ ingest, pathwayId: 'S1' })).data;
    expect(boundary.pathwayId).toBe('S1');
    expect(boundary.landingPromiseClaims.length).toBeGreaterThan(0);
    expect(validateStage711ForLock(boundary)).toBeNull();

    const generated = (
      await provider.generateCandidates({ ingest, boundary })
    ).data;
    const features = recomputeFeatureCredits(generated.features);
    const candidates = {
      processStep: 'shortlist_features' as const,
      pathwayId: 'S1' as const,
      features,
      journeys: generated.journeys.map((j) => ({ ...j, approved: true })),
      ratCoverage: generated.ratCoverage,
    };
    expect(features.some((f) => f.pri && f.sev)).toBe(true);
    for (const f of features) {
      expect(f.effortCredits).toBeGreaterThanOrEqual(0);
      expect(f.effortCredits).toBeCloseTo((f.effortDays * 100) / 45, 1);
    }
    expect(validateStage712ForLock(candidates)).toBeNull();

    const cracks = (
      await provider.generateCrackChecks({
        features,
        journeys: candidates.journeys,
      })
    ).data;
    const meter = recomputeScopeMeter(features, {
      buildCapDays: boundary.buildCapDays,
      creditBudget: boundary.creditBudget,
    });
    // Ensure within budget for lock — demote excess if stub overshoots
    let scoped = features;
    if (!meter.withinCap) {
      scoped = features.map((f) =>
        f.featId === 'FEAT-04' || f.moscow === 'could'
          ? f
          : f.effortDays > 8 && f.moscow === 'must' && f.pri !== 'P0'
            ? { ...f, moscow: 'should' as const, targetRelease: 'v1.1' as const }
            : f,
      );
    }
    let ruthless = {
      ...emptyStage713Draft(),
      pathwayId: 'S1' as const,
      features: scoped,
      crackChecks: cracks.map((c) =>
        c.severity === 'blocker' ? { ...c, resolved: true } : c,
      ),
      cutRationaleByFeatId: {},
      ...recomputeScopeMeter(scoped, {
        buildCapDays: boundary.buildCapDays,
        creditBudget: boundary.creditBudget,
      }),
    };
    if (!ruthless.withinCap) {
      scoped = scoped.map((f) =>
        f.moscow === 'must' && f.deliveryMode === 'software' && f.pri === 'P2'
          ? { ...f, moscow: 'should' as const, targetRelease: 'v1.1' as const }
          : f,
      );
      // Force-fit: keep only landing + core under cap via concierge on heavy items
      scoped = scoped.map((f) => {
        if (f.moscow !== 'must' || f.targetRelease !== 'v1.0') return f;
        if (f.effortDays >= 8 && f.pri !== 'P0') {
          return { ...f, deliveryMode: 'hybrid' as const };
        }
        return f;
      });
      ruthless = {
        ...ruthless,
        features: scoped,
        ...recomputeScopeMeter(scoped, {
          buildCapDays: boundary.buildCapDays,
          creditBudget: boundary.creditBudget,
        }),
        crackChecks: (
          await provider.generateCrackChecks({
            features: scoped,
            journeys: candidates.journeys,
          })
        ).data.map((c) => (c.severity === 'blocker' ? { ...c, resolved: true } : c)),
      };
    }
    expect(ruthless.withinCap).toBe(true);
    expect(validateStage713ForLock(ruthless, boundary)).toBeNull();

    const prd: PrdDraft = {
      processStep: 'lock',
      pathwayId: 'S1',
      releaseName: 'MVP v1.0',
      beachheadIcpIds: ingest.finalIcps.map((i) => i.icpId),
      creditBudget: boundary.creditBudget,
      buildTimeBoxDays: boundary.buildCapDays,
      activationGoals: ['Complete UJ-01'],
      retentionGoals: ['D7 return'],
      explicitNonGoals: scoped.filter((f) => f.moscow === 'wont').map((f) => f.name),
      journeys: candidates.journeys,
      features: scoped,
      nfr: {
        telemetryEvents: [{ event: 'mvp_activation', purpose: 'Aha!' }],
      },
    };
    const md = await provider.derivePrdMarkdown({
      boundary,
      features: scoped,
      journeys: candidates.journeys,
      nfr: prd.nfr,
      releaseName: prd.releaseName,
    });
    expect(md.data).toContain('MVP v1.0');
    expect(validatePrdForLock(prd, boundary)).toBeNull();

    // Sanity: empty boundary fails lock
    expect(validateStage711ForLock(emptyStage711Draft())).not.toBeNull();
  });

  it('rejects over-budget PRD lock', async () => {
    const provider = createStubMvpProvider();
    const boundary = (await provider.generateBoundary({ ingest, pathwayId: 'S1' })).data;
    const { features, journeys } = (
      await provider.generateCandidates({ ingest, boundary })
    ).data;
    const bloated = recomputeFeatureCredits(
      features.map((f) =>
        f.moscow === 'must'
          ? { ...f, effortDays: 40, deliveryMode: 'software' as const, targetRelease: 'v1.0' as const }
          : f,
      ),
    );
    const prd: PrdDraft = {
      processStep: 'lock',
      pathwayId: 'S1',
      releaseName: 'MVP v1.0',
      beachheadIcpIds: [],
      creditBudget: boundary.creditBudget,
      buildTimeBoxDays: boundary.buildCapDays,
      activationGoals: [],
      retentionGoals: [],
      explicitNonGoals: [],
      journeys,
      features: bloated,
      nfr: { telemetryEvents: [] },
    };
    expect(validatePrdForLock(prd, boundary)).toMatch(/Over budget|budget/i);
  });
});
