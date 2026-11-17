import {
  emptyStage711Draft,
  type FeatureCandidate,
  type Stage711BoundaryDraft,
  type UserJourney,
} from '@/lib/mvp/artifacts/schemas';
import {
  DEFAULT_CREDIT_BUDGET,
  DEFAULT_DAY_CAP,
  daysToCredits,
  effectiveCreditBudget,
} from '@/lib/mvp/budget/credits';
import { seedMustHavesFromLandingPromises } from '@/lib/mvp/guardrails/landing-promise';
import { personaGuardrailsFor } from '@/lib/mvp/guardrails/persona-pushback';
import type { Phase67IngestPack } from '@/lib/mvp/ingest/phase6-ingest';
import { selectPathwayOrDefault } from '@/lib/mvp/pathways/select-default-pathway';
import type { ScopingPathwayId } from '@/lib/mvp/pathways/types';
import { buildCrackChecks } from '@/lib/mvp/ruthless/crack-check';
import type { MvpScopingProvider, ProviderResult } from './types';

function feat(
  partial: Omit<FeatureCandidate, 'effortCredits'> & { effortCredits?: number },
): FeatureCandidate {
  return {
    ...partial,
    effortCredits: daysToCredits(partial.effortDays),
    upstreamIds: partial.upstreamIds || [],
    journeyIds: partial.journeyIds || [],
  };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function buildExtraFeatures(
  ingest: Phase67IngestPack,
  startIndex: number,
  pathwayId: ScopingPathwayId,
): FeatureCandidate[] {
  const friction = ingest.frictions[0];
  const anxiety = ingest.anxieties[0] || 'Adoption anxiety from Phase 4';
  const rat = ingest.top3Rats[0];
  const extras: FeatureCandidate[] = [
    feat({
      featId: `FEAT-${pad(startIndex)}`,
      name: friction?.title ? `Resolve: ${friction.title}` : 'Core wedge workflow',
      upstreamIds: [friction?.id, 'FRIC'].filter(Boolean) as string[],
      valueSummary:
        friction?.detail ||
        ingest.quantifiedPainHint ||
        'Delivers the acute bottleneck removal for the beachhead ICP.',
      effortDays: 8,
      deliveryMode: 'software',
      moscow: 'must',
      pri: 'P0',
      sev: 'Sev-1',
      targetRelease: 'v1.0',
      journeyIds: [],
      scopeSignal: 'keep',
    }),
    feat({
      featId: `FEAT-${pad(startIndex + 1)}`,
      name: 'Anxiety killer (trust proof)',
      upstreamIds: ['anxiety'],
      valueSummary: `Addresses: ${anxiety}`,
      effortDays: 5,
      deliveryMode: 'hybrid',
      moscow: 'must',
      pri: 'P1',
      sev: 'Sev-2',
      targetRelease: 'v1.0',
      journeyIds: [],
      scopeSignal: 'keep',
    }),
    feat({
      featId: `FEAT-${pad(startIndex + 2)}`,
      name: 'Activation onboarding loop',
      upstreamIds: rat ? [rat.id] : ['activation'],
      valueSummary: rat?.statement || 'First successful Aha! within Soft Launch WAU window.',
      effortDays: 6,
      deliveryMode: 'software',
      moscow: 'must',
      pri: 'P1',
      sev: 'Sev-2',
      targetRelease: 'v1.0',
      journeyIds: [],
      scopeSignal: 'keep',
    }),
    feat({
      featId: `FEAT-${pad(startIndex + 3)}`,
      name: 'Admin / SSO / multi-tenant hierarchy',
      upstreamIds: ['defer'],
      valueSummary: 'Enterprise packaging — defer until signed redline.',
      effortDays: 20,
      deliveryMode: 'software',
      moscow: 'could',
      pri: 'P2',
      sev: 'Sev-4',
      targetRelease: 'v2.0',
      journeyIds: [],
      scopeSignal: 'challenge',
    }),
    feat({
      featId: `FEAT-${pad(startIndex + 4)}`,
      name: 'Nice-to-have analytics dashboard',
      upstreamIds: ['nice'],
      valueSummary: 'Helpful later; not required for core Aha!.',
      effortDays: 10,
      deliveryMode: 'software',
      moscow: 'should',
      pri: 'P1',
      sev: 'Sev-3',
      targetRelease: 'v1.1',
      journeyIds: [],
      scopeSignal: 'challenge',
    }),
  ];

  if (pathwayId === 'S4') {
    return extras.map((f, i) => ({
      ...f,
      riskScores: {
        value: Math.max(1, 5 - i),
        usability: 4,
        feasibility: f.effortDays > 15 ? 2 : 4,
        viability: f.moscow === 'must' ? 4 : 3,
      },
    }));
  }
  return extras;
}

function buildJourneys(
  ingest: Phase67IngestPack,
  features: FeatureCandidate[],
): UserJourney[] {
  const must = features.filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0');
  const icps = ingest.finalIcps.slice(0, 2);
  const journeys: UserJourney[] = [];

  for (let i = 0; i < Math.max(icps.length, 1) && i < 2; i += 1) {
    const icp = icps[i];
    const slice = must.slice(0, Math.min(5, must.length));
    const steps = slice.map((f, si) => ({
      stepId: `S${i + 1}-${si + 1}`,
      label: f.name,
      featId: f.featId,
      conciergeHandoff: f.deliveryMode === 'concierge',
    }));
    if (steps.length < 5 && must[0]) {
      while (steps.length < 5) {
        steps.push({
          stepId: `S${i + 1}-${steps.length + 1}`,
          label: 'Confirm outcome / export',
          featId: must[0].featId,
          conciergeHandoff: false,
        });
      }
    }
    journeys.push({
      ujId: `UJ-0${i + 1}`,
      persona: icp?.segmentLabel || ingest.targetIcpHint || 'Beachhead persona',
      icpId: icp?.icpId,
      buyingCenterRole: icp?.buyingCenterRole || 'Economic Buyer / Daily User',
      trigger: ingest.frictions[0]?.switchingTrigger || 'Acute workflow failure',
      steps,
      ahaOutcome: ingest.xyzNarrative || 'Core Aha! delivered end-to-end',
      approved: false,
    });
  }

  const withJourneyIds = features.map((f) => ({
    ...f,
    journeyIds: journeys.filter((j) => j.steps.some((s) => s.featId === f.featId)).map((j) => j.ujId),
  }));
  void withJourneyIds;

  return journeys;
}

function attachJourneyIds(
  features: FeatureCandidate[],
  journeys: UserJourney[],
): FeatureCandidate[] {
  return features.map((f) => ({
    ...f,
    journeyIds: journeys
      .filter((j) => j.steps.some((s) => s.featId === f.featId))
      .map((j) => j.ujId),
  }));
}

function buildBoundary(
  ingest: Phase67IngestPack,
  pathwayId: ScopingPathwayId,
): Stage711BoundaryDraft {
  const buildCapDays = DEFAULT_DAY_CAP;
  const creditBudget = effectiveCreditBudget(buildCapDays);
  const wedge =
    ingest.xyzNarrative ||
    ingest.frictions[0]?.title ||
    'Kill the acute beachhead bottleneck validated in Phase 6';
  return {
    ...emptyStage711Draft(),
    processStep: 'confirm_budget',
    pathwayId,
    wedgeStatement: wedge,
    verticalSliceStatement: `Input → ${wedge} → measurable Aha! export for ${ingest.finalIcps[0]?.segmentLabel || 'beachhead ICP'}`,
    validatedLearningGoal:
      ingest.top3Rats[0]?.statement ||
      'Confirm Soft Launch activation on the painted-door promise within the credit/day budget',
    creditBudget: Math.min(creditBudget, DEFAULT_CREDIT_BUDGET),
    buildCapDays,
    founderArchetype: ingest.founderArchetype,
    personaGuardrailsApplied: personaGuardrailsFor(ingest.founderArchetype),
    fourRisks: {
      value: { ok: true, notes: 'Tied to Phase 6 landing promise + ICP' },
      usability: { ok: true, notes: 'Happy-path journeys ≤ 7 steps' },
      feasibility: { ok: true, notes: `Within ${buildCapDays} builder days` },
      viability: { ok: true, notes: 'Concierge/hybrid allowed to protect unit econ' },
    },
    landingPromiseClaims: ingest.landingPromiseClaims.slice(0, 6),
    crHighPassWarn: !ingest.hasCrHighPass,
    executiveMemoMarkdown: `Pathway **${pathwayId}**. Budget **${DEFAULT_CREDIT_BUDGET} credits ≈ ${DEFAULT_DAY_CAP} days**.`,
  };
}

export function createStubMvpProvider(): MvpScopingProvider {
  return {
    async generateBoundary({ ingest, pathwayId }) {
      const id = selectPathwayOrDefault(pathwayId, ingest);
      return { data: buildBoundary(ingest, id), provider: 'stub' };
    },

    async generateCandidates({ ingest, boundary }) {
      const pathwayId = boundary.pathwayId;
      const claimSeed = (
        boundary.landingPromiseClaims.length
          ? boundary.landingPromiseClaims
          : ingest.landingPromiseClaims.slice(0, 3)
      ).map((c) => ({
        id: c.id,
        claim: c.claim,
        sourceExpId: c.sourceExpId,
        sourceCopyField: c.sourceCopyField,
      }));
      const landingFeats = seedMustHavesFromLandingPromises(claimSeed, 1);
      const start = landingFeats.length + 1;
      let extras = buildExtraFeatures(ingest, start, pathwayId);

      if (pathwayId === 'S3') {
        const ratIds = new Set(ingest.top3Rats.map((r) => r.id));
        extras = extras.map((f) => {
          const hitsRat = f.upstreamIds.some((u) => ratIds.has(u) || u.startsWith('RAT'));
          if (f.moscow === 'must' && !hitsRat && !f.upstreamIds.some((u) => u.startsWith('landing:'))) {
            return { ...f, moscow: 'should' as const, scopeSignal: 'challenge' as const };
          }
          return f;
        });
      }

      let features = [...landingFeats, ...extras];
      let journeys = buildJourneys(ingest, features);

      if (pathwayId === 'S2') {
        // Journey-first: rebuild journeys then ensure every step has a FEAT
        journeys = buildJourneys(ingest, features);
        for (const uj of journeys) {
          for (const step of uj.steps) {
            if (step.featId && !features.some((f) => f.featId === step.featId)) {
              features.push(
                feat({
                  featId: step.featId,
                  name: step.label,
                  upstreamIds: ['journey-glue'],
                  valueSummary: `Glue for ${uj.ujId}`,
                  effortDays: 2,
                  deliveryMode: 'software',
                  moscow: 'must',
                  pri: 'P1',
                  sev: 'Sev-2',
                  targetRelease: 'v1.0',
                  journeyIds: [uj.ujId],
                  scopeSignal: 'keep',
                }),
              );
            }
          }
        }
      }

      features = attachJourneyIds(features, journeys);

      const ratCoverage =
        pathwayId === 'S3'
          ? ingest.top3Rats.map((r) => ({
              ratId: r.id,
              featIds: features
                .filter((f) => f.upstreamIds.includes(r.id) || f.valueSummary.includes(r.statement.slice(0, 24)))
                .map((f) => f.featId),
            }))
          : undefined;

      return {
        data: { features, journeys, ratCoverage },
        provider: 'stub',
      };
    },

    async generateCrackChecks({ features, journeys }) {
      return { data: buildCrackChecks({ features, journeys }), provider: 'stub' };
    },

    async derivePrdMarkdown({ boundary, features, journeys, nfr, releaseName }) {
      const must = features.filter((f) => f.moscow === 'must' && f.targetRelease === 'v1.0');
      const lines = [
        `# ${releaseName}`,
        '',
        `Pathway: **${boundary.pathwayId}**`,
        `Budget: **${boundary.creditBudget} credits ≈ ${boundary.buildCapDays} builder days**`,
        '',
        '## Wedge',
        boundary.wedgeStatement,
        '',
        '## Must-Have features',
        ...must.map(
          (f) =>
            `- **${f.featId}** ${f.name} — ${f.effortDays}d (≈ ${f.effortCredits} credits) · Pri ${f.pri} · Sev ${f.sev} · ${f.deliveryMode}`,
        ),
        '',
        '## Journeys',
        ...journeys.map(
          (j) =>
            `- **${j.ujId}** (${j.persona}): ${j.steps.map((s) => s.label).join(' → ')} → ${j.ahaOutcome}`,
        ),
        '',
        '## NFR / Telemetry',
        nfr.accuracyNotes || '_TBD_',
        ...(nfr.telemetryEvents || []).map((t) => `- \`${t.event}\`: ${t.purpose}`),
        '',
        '## Non-goals',
        ...features
          .filter((f) => f.moscow === 'wont' || f.targetRelease !== 'v1.0')
          .map((f) => `- ${f.featId}: ${f.name}`),
      ];
      return { data: lines.join('\n'), provider: 'stub' };
    },
  };
}
