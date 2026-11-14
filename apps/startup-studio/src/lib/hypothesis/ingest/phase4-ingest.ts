import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFact } from '@/lib/workspace-memory/facts';
import {
  PHASE4_MASTER_ARTIFACT_KEY,
  type Phase4Master,
} from '@/lib/problem-validation/artifacts/phase4-master-schema';
import { loadValidationIngest } from '@/lib/problem-validation/ingest/phase1-2-3-ingest';

export type Phase4IngestPack = {
  phase4Locked: boolean;
  beachheads: Array<{
    segmentId: string;
    name: string;
    painConfirmationPercent: number;
    quantifiedStatusQuoLoss: string;
    pilotOptInCount: number;
  }>;
  frictions: Array<{
    id: string;
    title: string;
    detail: string;
    switchingTrigger: string;
  }>;
  alternatives: Array<{ name: string; functionalFailureMode: string }>;
  fourForces: { push: string; pull: string; anxiety: string; habit: string };
  criticalAdoptionAnxiety?: string;
  guardrails: string[];
  designPartnerWarmPoolSize: number;
  targetAcvFloorUsd?: number;
  primaryHypothesisTitle?: string;
  targetIcpHint?: string;
  statusQuoHint?: string;
  quantifiedPainHint?: string;
  founderTrack: 'bootstrapped' | 'venture';
};

function unwrapPhase4(payload: unknown): Phase4Master | null {
  if (!payload || typeof payload !== 'object') return null;
  const p = payload as { locked?: Phase4Master } & Partial<Phase4Master>;
  if (p.locked?.status === 'COMPLETED & LOCKED') return p.locked;
  if (p.status === 'COMPLETED & LOCKED') return p as Phase4Master;
  return null;
}

export async function loadPhase4Ingest(
  tenantId: string,
  userId: string,
): Promise<Phase4IngestPack> {
  const [phase4Art, prior, trackFact] = await Promise.all([
    getLatestArtifact({
      tenantId,
      userId,
      artifactKey: PHASE4_MASTER_ARTIFACT_KEY,
    }),
    loadValidationIngest(tenantId, userId),
    getFact(tenantId, userId, 'founder.track'),
  ]);

  const master = phase4Art?.status === 'locked' ? unwrapPhase4(phase4Art.payload) : null;

  const trackRaw =
    typeof trackFact?.value === 'string' ? trackFact.value.toLowerCase() : '';
  const founderTrack: 'bootstrapped' | 'venture' =
    trackRaw.includes('venture') || trackRaw.includes('vc') ? 'venture' : 'bootstrapped';

  if (!master) {
    return {
      phase4Locked: false,
      beachheads: [],
      frictions: [],
      alternatives: [],
      fourForces: { push: '', pull: '', anxiety: '', habit: '' },
      guardrails: [],
      designPartnerWarmPoolSize: 0,
      targetAcvFloorUsd: prior.targetAcvFloorUsd,
      primaryHypothesisTitle: prior.primaryHypothesisTitle,
      targetIcpHint: prior.targetIcpHint,
      statusQuoHint: prior.statusQuoHint,
      quantifiedPainHint: prior.quantifiedPainHint,
      founderTrack,
    };
  }

  const forces = master.jtbdStatusQuoSynthesis.fourForces;
  return {
    phase4Locked: true,
    beachheads: master.validatedIcpBeachheads.map((b) => ({
      segmentId: b.segmentId,
      name: b.name,
      painConfirmationPercent: b.painConfirmationPercent,
      quantifiedStatusQuoLoss: b.quantifiedStatusQuoLoss,
      pilotOptInCount: b.pilotOptInCount,
    })),
    frictions: master.jtbdStatusQuoSynthesis.universalFrictionPoints.map((f) => ({
      id: f.id,
      title: f.title,
      detail: f.detail,
      switchingTrigger: f.switchingTrigger,
    })),
    alternatives: master.jtbdStatusQuoSynthesis.primaryAlternatives.map((a) => ({
      name: a.name,
      functionalFailureMode: a.functionalFailureMode,
    })),
    fourForces: {
      push: forces.push || '',
      pull: forces.pull || '',
      anxiety: forces.anxiety || '',
      habit: forces.habit || '',
    },
    criticalAdoptionAnxiety: master.jtbdStatusQuoSynthesis.criticalAdoptionAnxiety,
    guardrails: master.phase5Handoff.mandatorySolutionGuardrails || [],
    designPartnerWarmPoolSize: master.phase5Handoff.designPartnerWarmPoolSize,
    targetAcvFloorUsd: prior.targetAcvFloorUsd,
    primaryHypothesisTitle: prior.primaryHypothesisTitle,
    targetIcpHint: prior.targetIcpHint,
    statusQuoHint: prior.statusQuoHint,
    quantifiedPainHint: prior.quantifiedPainHint,
    founderTrack,
  };
}
