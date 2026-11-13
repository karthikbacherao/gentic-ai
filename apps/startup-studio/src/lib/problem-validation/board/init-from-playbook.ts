import {
  emptyBoardDraft,
  emptyFunnelRow,
  type BoardDraft,
} from '@/lib/problem-validation/artifacts/board-schema';
import type { Stage42PlaybookArtifact } from '@/lib/problem-validation/artifacts/playbook-schema';
import { PLAYBOOK_ARTIFACT_KEY } from '@/lib/problem-validation/artifacts/keys';

export function initBoardFromPlaybook(playbook: Stage42PlaybookArtifact): BoardDraft {
  return {
    ...emptyBoardDraft(),
    playbookRef: PLAYBOOK_ARTIFACT_KEY,
    funnelByExperiment: playbook.experiments.map((exp) =>
      emptyFunnelRow(exp.experimentId, exp.funnelTargets.targetCalls, {
        name: `${exp.experimentId} · ${exp.segmentName || exp.segmentId}`,
        whatsBeingDiscovered: `Whether ${exp.segmentName || exp.segmentId} confirms acute past-behavior pain via Mom Test interviews.`,
        goals: exp.conversionTargetMeasurement,
        whatsBeingTested: exp.outreachAngle,
      }),
    ),
    interviews: [],
  };
}
