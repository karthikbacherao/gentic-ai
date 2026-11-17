import { describe, expect, it } from 'vitest';
import {
  emptyStage61Draft,
  formatAToFormatB,
  hasPsychographicLanguage,
  validateStage61ForLock,
  type IcpFormatARow,
} from '@/lib/pretotyping/artifacts/icp-schemas';
import {
  emptyStage62Draft,
  validateStage62ForLock,
  type LandingExperimentRow,
} from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  allCopyApproved,
  computeVerdict,
  emptyStage63CopyDraft,
  normalizeStage63CopyDraft,
  stage63CopyDraftSchema,
  validateQualitativeFollowUpsComplete,
  type LandingCopyPage,
  validateStage63CopyForApprove,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';
import { createStubPretotypingProvider } from '@/lib/pretotyping/provider/stub-provider';
import type { Phase15IngestPack } from '@/lib/pretotyping/ingest/phase5-ingest';

function sampleRow(id: string, status: IcpFormatARow['status'] = 'CANDIDATE'): IcpFormatARow {
  return {
    segmentLabel: `Segment ${id}`,
    icpId: id as IcpFormatARow['icpId'],
    oneLineStrictDefinition:
      'First-time operators in B2B SaaS under 10 employees in SF/Bengaluru, paying for workarounds weekly, with active trigger bottlenecks, excluding funded teams with live replacements.',
    model: 'B2B',
    industryVertical: 'SaaS',
    geo: 'Global tech hubs',
    firmographicFilters: { team: '1-5' },
    domainQualifiers: { slice: 'A' },
    observablePriorBehaviors: ['Pays for tool X', 'Posts in community Y'],
    triggerPainAndEvent: 'Burns >$200/mo without pipeline',
    buyingCenter: {
      economicBuyer: 'Founder',
      dailyUser: 'Founder',
      influencer: 'Mentor',
      blocker: 'Agency',
    },
    primaryChannels: ['Indie Hackers', 'r/SaaS'],
    selectionCriteria: ['Bootstrapped', 'Pre-revenue', 'Active spend'],
    eliminationCriteria: ['VC funded', 'In-house CTO', 'Outside geo'],
    auletHxcScore: 4,
    auletRationale: 'Strong pain confirmation',
    phase4Signal: { painConfirmPercent: 70 },
    status,
    eliminationNote: status === 'ELIMINATED' ? 'Not selected' : undefined,
  };
}

const ingest: Phase15IngestPack = {
  phase4Locked: true,
  phase5Locked: true,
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
  fourForces: { push: '', pull: '', anxiety: '', habit: '' },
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
};

describe('pretotyping schemas', () => {
  it('flags psychographic language', () => {
    expect(hasPsychographicLanguage('fears peers will reject')).toBe(true);
    expect(hasPsychographicLanguage('Pays AWS >$200/mo with $0 Stripe')).toBe(false);
  });

  it('validates Stage 6.1 lock with K=2–3', () => {
    const ids = ['ICP-01A.1', 'ICP-01A.2', 'ICP-01B.1', 'ICP-01B.2', 'ICP-01C.1', 'ICP-01C.2'];
    const formatA = ids.map((id, i) =>
      sampleRow(id, i < 2 ? 'SELECTED_FINAL' : 'ELIMINATED'),
    );
    const formatB = formatA.filter((r) => r.status === 'SELECTED_FINAL').map(formatAToFormatB);
    const draft = {
      ...emptyStage61Draft(),
      formatA,
      formatB,
      hypotheses: formatB.map((b) => ({
        hypothesisId: b.icpId.replace('ICP-', 'HYP-'),
        icpId: b.icpId,
        segmentHook: b.segmentSubSegment,
        assumptionA: 'A',
        assumptionB: 'B',
        xyzH1: 'H1',
        xyzH0: 'H0',
        messagingToneCta: 'CTA',
        methodologyIvDv: 'IV/DV',
        trafficAndMinN: 'N=123',
        passIterateFail: 'Pass/Iterate/Fail',
        fatalRisksGuardrail: 'Beta waitlist',
      })),
      trafficAcknowledgement: true,
    };
    expect(validateStage61ForLock(draft)).toBeNull();
  });

  it('rejects K>3 and mixed isolation on Stage 6.2', () => {
    const exp = (id: string): LandingExperimentRow => ({
      experimentId: id.replace('ICP-', 'EXP-'),
      icpId: id,
      hypothesisId: id.replace('ICP-', 'HYP-'),
      routeOrUtmPlan: `/${id}`,
      messagingOutline: { hook: 'h', proof: 'p', cta: 'c', tone: 't' },
      independentVariable: 'hook',
      dependentVariables: ['signup'],
      trafficChannels: ['IH'],
      minSampleN: 123,
      passGate: 'pass',
      iterateGate: 'iterate',
      failGate: 'fail',
      linkedRatIds: [],
      risksAndGuardrails: 'beta',
      crHighSurveyPlanned: true,
      qualitativeFollowUpPlanned: true,
    });
    const draft = {
      ...emptyStage62Draft(),
      experiments: [exp('ICP-01A.1'), exp('ICP-01B.1')],
      isolationMode: 'mixed' as const,
      powerNotes: 'notes',
    };
    expect(validateStage62ForLock(draft, ['ICP-01A.1', 'ICP-01B.1'])).toMatch(/blocked/i);
  });

  it('validates Stage 6.3 copy approve and approval flags', () => {
    const page = (approved: boolean): LandingCopyPage => ({
      expId: 'EXP-01A.1',
      icpId: 'ICP-01A.1',
      hypId: 'HYP-01A.1',
      path: '/e/ICP-01A.1',
      utmCampaign: 'utm_a',
      hero: 'Hero',
      subhead: 'Subhead',
      proofBullets: ['proof'],
      ctaLabel: 'Join beta waitlist',
      waitlistFraming: 'Beta waitlist — painted door',
      surveyQuestions: ['Q1', 'Q2', 'Q3'],
      faqAeo: [{ q: 'What is this?', a: 'A painted-door test.' }],
      seo: { title: 'T', description: 'D' },
      approved,
    });
    const draft = { ...emptyStage63CopyDraft(), pages: [page(false)] };
    expect(validateStage63CopyForApprove(draft)).toBeNull();
    expect(allCopyApproved(draft)).toBe(false);
    expect(allCopyApproved({ ...draft, pages: [page(true)] })).toBe(true);
  });

  it('parses measure draft with filled follow-ups and Studio extras', () => {
    const page: LandingCopyPage = {
      expId: 'EXP-01A.1',
      icpId: 'ICP-01A.1',
      hypId: 'HYP-01A.1',
      path: '/e/ICP-01A.1',
      utmCampaign: 'utm_a',
      hero: 'Hero',
      subhead: 'Subhead',
      proofBullets: ['proof', ''],
      ctaLabel: 'Join beta waitlist',
      waitlistFraming: 'Beta waitlist — painted door',
      surveyQuestions: ['Q1', 'Q2', 'Q3', 'Q4'],
      faqAeo: [{ q: 'What is this?', a: 'A painted-door test.' }],
      seo: { title: 'T', description: 'D' },
      approved: true,
    };
    const draft = normalizeStage63CopyDraft({
      ...emptyStage63CopyDraft(),
      processStep: 'measure',
      pages: [{ ...page, sections: [{ key: 'hero', title: 'Hero' }] } as LandingCopyPage],
      qualitativeFollowUps: [
        {
          id: 'fu1',
          expId: 'EXP-01A.1',
          contactEmail: 'a@example.com',
          contactedAt: '2026-11-17',
          notes: 'Pain confirmed',
        },
        {
          id: 'fu2',
          expId: 'EXP-01A.1',
          contactEmail: 'Founder B',
          contactedAt: '2026-11-17',
          notes: 'Would pay for concierge',
        },
        {
          id: 'fu3',
          expId: 'EXP-01A.1',
          contactEmail: 'c@example.com',
          contactedAt: '2026-11-17',
          notes: 'Anxiety around switching',
        },
      ],
    });
    expect(validateQualitativeFollowUpsComplete(draft.qualitativeFollowUps)).toBeNull();
    const parsed = stage63CopyDraftSchema.safeParse(draft);
    expect(parsed.success).toBe(true);
    expect(validateQualitativeFollowUpsComplete([
      { id: 'x', expId: 'EXP-1', contactEmail: '', contactedAt: '2026-11-17', notes: 'n' },
    ])).toMatch(/contact/i);
  });

  it('computes painted-door verdict thresholds', () => {
    expect(computeVerdict({ signupRate: 0, crHigh: 0 })).toBe('pending');
    expect(computeVerdict({ signupRate: 0.12, crHigh: 0.07 })).toBe('pass');
    expect(computeVerdict({ signupRate: 0.05, crHigh: 0.02 })).toBe('fail');
    expect(computeVerdict({ signupRate: 0.08, crHigh: 0.05 })).toBe('iterate');
  });

  it('stub provider returns 6–9 Format A rows from ingest', async () => {
    const provider = createStubPretotypingProvider();
    const result = await provider.generateFormatA({ ingest });
    expect(result.data.length).toBeGreaterThanOrEqual(6);
    expect(result.data.length).toBeLessThanOrEqual(9);
    expect(result.data.every((r) => /^ICP-\d{2}[A-C]\.\d$/.test(r.icpId))).toBe(true);
  });
});
