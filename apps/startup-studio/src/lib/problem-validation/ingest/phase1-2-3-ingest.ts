import { getLatestArtifact } from '@/lib/founder-fit/artifacts/store';
import { getFact } from '@/lib/workspace-memory/facts';
import { PHASE2_MASTER_ARTIFACT_KEY } from '@/lib/ideation/artifacts/phase2-master-schema';
import { PHASE3_MASTER_ARTIFACT_KEY } from '@/lib/market-research/artifacts/keys';
import {
  EXIT_GATE_DEFAULTS,
  resolveInterviewFloor,
} from '@/lib/problem-validation/gate/exit-gate';

export type ValidationIngestContext = {
  interviewFloor: number;
  mandateOutOfNetworkMinRatio: number;
  targetAcvFloorUsd?: number;
  primaryHypothesisTitle?: string;
  targetIcpHint?: string;
  statusQuoHint?: string;
  quantifiedPainHint?: string;
  jtbdPainThemes: string[];
  buyerClassLabel?: string;
  industryLabel?: string;
};

export async function loadValidationIngest(
  tenantId: string,
  userId: string,
): Promise<ValidationIngestContext> {
  const [phase2, phase3, interviewFact] = await Promise.all([
    getLatestArtifact({ tenantId, userId, artifactKey: PHASE2_MASTER_ARTIFACT_KEY }),
    getLatestArtifact({ tenantId, userId, artifactKey: PHASE3_MASTER_ARTIFACT_KEY }),
    getFact(tenantId, userId, 'gate.phase3.interview_target'),
  ]);

  const interviewFloorRaw =
    typeof interviewFact?.value === 'number'
      ? interviewFact.value
      : typeof interviewFact?.value === 'string' && Number.isFinite(Number(interviewFact.value))
        ? Number(interviewFact.value)
        : EXIT_GATE_DEFAULTS.minPassedInterviews;

  const interviewFloor = resolveInterviewFloor(Math.floor(interviewFloorRaw));

  const phase2Locked = (phase2?.payload as {
    locked?: {
      finalProblemHypotheses?: Array<{
        title?: string;
        targetIcp?: string;
        statusQuo?: string;
        quantifiedPain?: string;
      }>;
    };
  } | null)?.locked;

  const primary = phase2Locked?.finalProblemHypotheses?.[0];

  type Phase3Shape = {
    targetAcvFloorUsd?: number;
    phase4Handoff?: { jtbdPainThemes?: string[] };
    displayTable?: { targetAcvUsd?: number };
  };
  const phase3Payload = phase3?.payload as
    | (Phase3Shape & { locked?: Phase3Shape })
    | null;

  const locked: Phase3Shape | undefined = phase3Payload?.locked ?? phase3Payload ?? undefined;
  const targetAcvFloorUsd =
    locked?.targetAcvFloorUsd ?? locked?.displayTable?.targetAcvUsd;
  const jtbdPainThemes = locked?.phase4Handoff?.jtbdPainThemes ?? [];

  return {
    interviewFloor,
    mandateOutOfNetworkMinRatio: 0.5,
    targetAcvFloorUsd,
    primaryHypothesisTitle: primary?.title,
    targetIcpHint: primary?.targetIcp,
    statusQuoHint: primary?.statusQuo,
    quantifiedPainHint: primary?.quantifiedPain,
    jtbdPainThemes,
  };
}
