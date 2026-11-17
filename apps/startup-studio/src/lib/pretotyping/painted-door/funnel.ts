import type { EventRecord } from '@/lib/db/types';
import type { LandingExperimentRow } from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import {
  computeVerdict,
  type Stage63CopyDraft,
  type Stage63DeployDraft,
} from '@/lib/pretotyping/artifacts/painted-door-schemas';

const FUNNEL_EVENTS = [
  'page_view',
  'cta_click',
  'email_submit',
  'survey_start',
  'survey_complete',
] as const;

export type FunnelArmAggregate = {
  expId: string;
  icpId: string;
  path: string;
  utmCampaign: string;
  stages: Array<{ event: (typeof FUNNEL_EVENTS)[number]; uniqueCount: number }>;
  visitors: number;
  ctaRate: number;
  signupRate: number;
  crHigh: number;
  playbookN: number;
  sampleMet: boolean;
  sampleGateBypass?: boolean;
  verdict: 'pass' | 'iterate' | 'fail' | 'pending';
  thresholds: { passSignup: number; passCrHigh: number; failBelow: number };
};

function propString(properties: Record<string, unknown> | null | undefined, key: string): string | null {
  if (!properties) return null;
  const v = properties[key];
  return typeof v === 'string' ? v : null;
}

export function aggregatePaintedDoorFunnel(input: {
  events: EventRecord[];
  copy: Stage63CopyDraft;
  deploy: Stage63DeployDraft;
  experiments: LandingExperimentRow[];
}): { arms: FunnelArmAggregate[]; qualitative: { count: number; minRequired: 3 } } {
  const thresholds = { passSignup: 0.12, passCrHigh: 0.07, failBelow: 0.06 };
  const expById = new Map(input.experiments.map((e) => [e.experimentId, e]));

  const arms = input.copy.pages.map((page) => {
    const playbook = expById.get(page.expId);
    const playbookN = playbook?.minSampleN ?? 123;
    const armEvents = input.events.filter((e) => {
      const props = e.properties as Record<string, unknown> | null;
      const expId = propString(props, 'expId');
      const icpId = propString(props, 'icpId');
      if (expId && expId === page.expId) return true;
      if (icpId && icpId === page.icpId) return true;
      if (e.path && page.path && e.path.includes(page.path)) return true;
      return false;
    });

    const uniqueByStage = (eventType: string) => {
      const set = new Set<string>();
      for (const ev of armEvents) {
        if (ev.eventType !== eventType) continue;
        set.add(ev.sessionId || ev.id);
      }
      return set.size;
    };

    const stages = FUNNEL_EVENTS.map((event) => ({
      event,
      uniqueCount: uniqueByStage(event),
    }));
    const visitors = stages[0]?.uniqueCount ?? 0;
    const cta = stages[1]?.uniqueCount ?? 0;
    const email = stages[2]?.uniqueCount ?? 0;
    const surveyComplete = stages[4]?.uniqueCount ?? 0;
    const signupRate = visitors > 0 ? email / visitors : 0;
    const crHigh = visitors > 0 ? surveyComplete / visitors : 0;
    const sampleMet = visitors >= playbookN;
    const verdict =
      visitors === 0
        ? 'pending'
        : computeVerdict({ signupRate, crHigh, ...thresholds });

    return {
      expId: page.expId,
      icpId: page.icpId,
      path: page.path,
      utmCampaign: page.utmCampaign,
      stages,
      visitors,
      ctaRate: visitors > 0 ? cta / visitors : 0,
      signupRate,
      crHigh,
      playbookN,
      sampleMet,
      sampleGateBypass: input.copy.sampleGateBypass || undefined,
      verdict,
      thresholds,
    };
  });

  return {
    arms,
    qualitative: {
      count: input.copy.qualitativeFollowUps.length,
      minRequired: 3,
    },
  };
}
