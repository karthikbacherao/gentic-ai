import type {
  FinalIcpHypothesis,
  IcpFormatARow,
  IcpFormatBRow,
  Stage61Draft,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import type {
  LandingExperimentRow,
  Stage62Draft,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import type { LandingCopyPage } from '@/lib/pretotyping/artifacts/painted-door-schemas';
import type { Phase15IngestPack } from '@/lib/pretotyping/ingest/phase5-ingest';
import type { PretotypingGenerationProvider, ProviderResult } from './types';

function slugRoute(label: string, idx: number): string {
  const base = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  return `/${base || `icp-${idx + 1}`}`;
}

function buildFormatA(ingest: Phase15IngestPack): IcpFormatARow[] {
  const beachheads = ingest.beachheads.slice(0, 3);
  const seeds =
    beachheads.length > 0
      ? beachheads
      : [
          {
            segmentId: 'BH-01',
            name: ingest.targetIcpHint || 'Primary beachhead',
            painConfirmationPercent: 60,
            quantifiedStatusQuoLoss: ingest.quantifiedPainHint || 'Status-quo loss',
            pilotOptInCount: 0,
          },
        ];

  const letters = ['A', 'B', 'C'] as const;
  const rows: IcpFormatARow[] = [];
  let macroIdx = 1;

  for (const seed of seeds.slice(0, 3)) {
    const letter = letters[(macroIdx - 1) % 3];
    for (let sub = 1; sub <= 2; sub += 1) {
      const icpId = `ICP-0${macroIdx}${letter}.${sub}` as const;
      const friction = ingest.frictions[(macroIdx + sub) % Math.max(ingest.frictions.length, 1)];
      const loss =
        seed.quantifiedStatusQuoLoss ||
        friction?.detail ||
        ingest.quantifiedPainHint ||
        'Quantified operational bottleneck from Phase 4';
      rows.push({
        segmentLabel: `${seed.name} — Sub-slice ${sub}`,
        icpId,
        oneLineStrictDefinition: `First-time operators in ${seed.name} (${ingest.industryHint || 'target vertical'}), ${ingest.geoHint || 'priority geos'}, with verifiable status-quo spend or workaround hours, active trigger "${friction?.title || 'workflow bottleneck'}", excluding funded teams with in-house solutions already live.`,
        model: 'B2B',
        industryVertical: ingest.industryHint || seed.name,
        geo: ingest.geoHint || 'Global tech hubs',
        firmographicFilters: {
          stage: 'pre-revenue or early revenue',
          team: 'solo to 5',
          capital: 'bootstrapped or micro-grant',
        },
        domainQualifiers: {
          slice: `Orthogonal axis ${sub}`,
          sourceSegment: seed.segmentId,
        },
        observablePriorBehaviors: [
          `Actively paying for or operating workarounds tied to: ${friction?.title || 'core friction'}`,
          `Documented outreach or discovery attempts in the last 30 days (Phase 4 signal n≈${seed.painConfirmationPercent || 0})`,
        ],
        triggerPainAndEvent:
          friction?.switchingTrigger ||
          friction?.detail ||
          loss,
        buyingCenter: {
          economicBuyer: 'Budget holder / personal card founder',
          dailyUser: 'Day-to-day operator of the workflow',
          influencer: 'Peer community / mentor',
          blocker: 'Incumbent tool owner or agency protecting billables',
        },
        primaryChannels: [
          'Named community / Slack or Discord where this slice gathers',
          'LinkedIn boolean or directory filter matching firmographics',
        ],
        selectionCriteria: [
          `Entity / team matches firmographic bounds for ${seed.name} (size, stage, capital)`,
          `Active observable spend or workaround hours on: ${friction?.title || 'core friction'}`,
          'Reachable via named channels (community, LinkedIn boolean, or directory) within 14 days',
          `Trigger context present now: ${friction?.switchingTrigger || 'urgent workflow bottleneck'}`,
        ],
        eliminationCriteria: [
          'Already shipped a live in-house replacement for this workflow',
          'Outside geo / stage / capital bounds in the one-line definition',
          'No verifiable status-quo spend, hours, or public workaround footprint',
          'Buying center cannot be mapped (no Economic Buyer or Daily User identifiable)',
        ],
        auletHxcScore: Math.min(5, Math.max(1, 2.5 + (seed.painConfirmationPercent || 40) / 40)),
        auletRationale: `Scored from Phase 4 pain confirmation (~${seed.painConfirmationPercent || 0}%) and beachhead accessibility.`,
        phase4Signal: {
          painConfirmPercent: seed.painConfirmationPercent,
          n: seed.pilotOptInCount,
          note: loss,
        },
        status: 'CANDIDATE',
      });
    }
    macroIdx += 1;
  }

  // Ensure 6–9 rows with unique hierarchical IDs
  let filler = 1;
  while (rows.length < 6) {
    const letter = letters[(filler - 1) % 3];
    const sub = (filler % 3) + 1;
    const icpId = `ICP-0${Math.min(6, filler)}${letter}.${sub}`;
    if (rows.some((r) => r.icpId === icpId)) {
      filler += 1;
      continue;
    }
    rows.push({
      ...rows[0],
      icpId,
      segmentLabel: `${rows[0].segmentLabel} (extra slice ${filler})`,
      status: 'CANDIDATE',
    });
    filler += 1;
  }
  return rows.slice(0, 9);
}

function buildHypotheses(
  ingest: Phase15IngestPack,
  finalists: IcpFormatBRow[],
): FinalIcpHypothesis[] {
  return finalists.map((f, idx) => {
    const hypId = f.icpId.replace('ICP-', 'HYP-');
    const rat = ingest.top3Rats[idx % Math.max(ingest.top3Rats.length, 1)];
    return {
      hypothesisId: hypId,
      icpId: f.icpId,
      segmentHook: f.segmentSubSegment,
      assumptionA: `This slice feels the trigger pain intensely enough to act: ${f.triggerPainQuantifiedLoss}`,
      assumptionB:
        rat?.statement ||
        'They will complete a short qualification survey after email capture on a dedicated page.',
      xyzH1:
        '≥12% of targeted unique visitors submit email and ≥7% complete the 3-question CR_High survey.',
      xyzH0: 'Signup <6% or survey completion collapses (CR_High <7%).',
      messagingToneCta: `Tone: plain language for ${f.segmentSubSegment}. CTA: Start validation / Join waitlist.`,
      methodologyIvDv: `Dedicated route experiment. IV: messaging hook for this ICP. DV: email capture %, CR_High %.`,
      trafficAndMinN: `${f.channelsAndSourcing}. Target N: 123–167 unique visitors (min 93 at 90% conf).`,
      passIterateFail:
        'Pass ≥12% signup AND ≥7% CR_High → advance. Iterate 6–11%. Fail <6% → prune/pivot slice.',
      fatalRisksGuardrail:
        'Label as Beta Waitlist / Concierge. Pair CR_High with 48-hr qualitative follow-ups; do not treat clicks as truth.',
    };
  });
}

function buildExperiments(
  ingest: Phase15IngestPack,
  finalists: IcpFormatBRow[],
  hypotheses: FinalIcpHypothesis[],
): LandingExperimentRow[] {
  return finalists.map((f, idx) => {
    const hyp = hypotheses.find((h) => h.icpId === f.icpId) || hypotheses[idx];
    const ratIds = ingest.top3Rats.slice(0, 2).map((r) => r.id);
    return {
      experimentId: f.icpId.replace('ICP-', 'EXP-'),
      icpId: f.icpId,
      hypothesisId: hyp?.hypothesisId || f.icpId.replace('ICP-', 'HYP-'),
      routeOrUtmPlan: slugRoute(f.segmentSubSegment, idx),
      messagingOutline: {
        hook: hyp?.segmentHook || f.segmentSubSegment,
        proof: f.triggerPainQuantifiedLoss,
        cta: 'Join the waitlist',
        tone: 'Plain language, concrete $/hr pain',
      },
      independentVariable: 'ICP-specific hook + CTA',
      dependentVariables: ['email_capture_rate', 'cr_high_rate'],
      trafficChannels: f.channelsAndSourcing.split(';').map((s) => s.trim()).filter(Boolean),
      minSampleN: 123,
      passGate: '≥12% email signup AND ≥7% CR_High',
      iterateGate: '6–11% signup → A/B hook/CTA',
      failGate: '<6% signup → kill or re-slice ICP',
      linkedRatIds: ratIds,
      risksAndGuardrails: hyp?.fatalRisksGuardrail || 'Beta waitlist framing + 48h follow-ups',
      crHighSurveyPlanned: true,
      qualitativeFollowUpPlanned: true,
    };
  });
}

function buildLandingCopy(
  _ingest: Phase15IngestPack,
  stage61: Stage61Draft,
  stage62: Stage62Draft,
): LandingCopyPage[] {
  return stage62.experiments.map((exp) => {
    const hyp = stage61.hypotheses.find((h) => h.icpId === exp.icpId);
    const path = exp.routeOrUtmPlan.startsWith('/')
      ? exp.routeOrUtmPlan
      : `/e/${exp.experimentId}`;
    const utmCampaign = `exp-${exp.experimentId}`;
    return {
      expId: exp.experimentId,
      icpId: exp.icpId,
      hypId: exp.hypothesisId,
      path,
      utmCampaign,
      hero: exp.messagingOutline.hook,
      subhead: `${exp.messagingOutline.proof} — join a Beta Waitlist while we validate demand.`,
      proofBullets: [
        exp.messagingOutline.proof,
        hyp?.assumptionA || 'Observable status-quo spend or workaround hours',
        'Concierge onboarding for early design partners',
      ],
      ctaLabel: exp.messagingOutline.cta || 'Join the Beta Waitlist',
      waitlistFraming:
        'Beta Waitlist / Concierge — this is a painted-door test; no full product yet.',
      surveyQuestions: [
        'What workaround do you use today for this problem?',
        'How urgent is solving this in the next 30 days?',
        'Would you take a 20-minute concierge call this week?',
      ],
      faqAeo: [
        {
          q: 'Is the product live?',
          a: 'Not yet. This page measures demand via a Beta Waitlist and optional Concierge follow-up.',
        },
        {
          q: 'Who is this for?',
          a: hyp?.segmentHook || exp.messagingOutline.hook,
        },
      ],
      seo: {
        title: `${exp.messagingOutline.hook} | Beta Waitlist`,
        description: exp.messagingOutline.proof.slice(0, 155),
      },
      approved: false,
    };
  });
}

export function createStubPretotypingProvider(): PretotypingGenerationProvider {
  return {
    async generateFormatA({ ingest }) {
      return { data: buildFormatA(ingest), provider: 'stub' };
    },
    async generateHypotheses({ ingest, finalists }) {
      return { data: buildHypotheses(ingest, finalists), provider: 'stub' };
    },
    async generateExperimentPlaybook({ ingest, stage61 }) {
      const hyps =
        stage61.hypotheses.length > 0
          ? stage61.hypotheses
          : buildHypotheses(ingest, stage61.formatB);
      return {
        data: buildExperiments(ingest, stage61.formatB, hyps),
        provider: 'stub',
      };
    },
    async generateLandingCopy({ ingest, stage61, stage62 }) {
      return { data: buildLandingCopy(ingest, stage61, stage62), provider: 'stub' };
    },
  };
}

export type { ProviderResult };
