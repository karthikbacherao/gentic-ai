import { EXPERIMENT_IDS } from '@/lib/problem-validation/artifacts/keys';
import {
  stage41IcpArtifactSchema,
  type IcpDraft,
  type Stage41IcpArtifact,
} from '@/lib/problem-validation/artifacts/icp-schema';

export function buildLockedIcpArtifact(input: {
  draft: IcpDraft;
  interviewFloor: number;
  mandateOutOfNetworkMinRatio?: number;
}): { ok: true; artifact: Stage41IcpArtifact } | { ok: false; error: string } {
  const { draft } = input;
  if (draft.candidates.length < 6) {
    return { ok: false, error: 'Generate 6 ICP candidates before locking' };
  }
  if (draft.rankedSegmentIds.length < 6) {
    return { ok: false, error: 'Rank all 6 ICP candidates before locking' };
  }

  const byId = Object.fromEntries(draft.candidates.map((c) => [c.segmentId, c]));
  const top5Ids = draft.rankedSegmentIds.slice(0, 5);
  const reserveId = draft.reserveSegmentId || draft.rankedSegmentIds[5];

  for (const segmentId of top5Ids) {
    if (!draft.hypothesesBySegmentId[segmentId]) {
      return {
        ok: false,
        error: 'Generate ICP hypotheses for all Top 5 segments before locking',
      };
    }
  }

  const prioritized = top5Ids.map((segmentId, index) => {
    const candidate = byId[segmentId];
    const hypothesis = draft.hypothesesBySegmentId[segmentId];
    if (!candidate || !hypothesis) return null;
    const quota = draft.quotasBySegmentId[segmentId];
    if (!quota || quota < 1) return null;
    return {
      ...candidate,
      priorityRank: (index + 1) as 1 | 2 | 3 | 4 | 5,
      experimentId: EXPERIMENT_IDS[index],
      targetInterviewQuota: quota,
      hypothesis,
    };
  });

  if (prioritized.some((p) => !p)) {
    return { ok: false, error: 'Top 5 segments need positive interview quotas and hypotheses' };
  }

  const totalTargetInterviews = prioritized.reduce(
    (sum, p) => sum + (p?.targetInterviewQuota ?? 0),
    0,
  );
  if (totalTargetInterviews < input.interviewFloor) {
    return {
      ok: false,
      error: `Total interview quota (${totalTargetInterviews}) must be ≥ interview floor (${input.interviewFloor})`,
    };
  }

  const artifact = {
    status: 'COMPLETED & LOCKED' as const,
    schemaVersion: '4.2.0' as const,
    guardrailsActive: {
      lockIdeTab: true as const,
      mandateOutOfNetworkMinRatio: input.mandateOutOfNetworkMinRatio ?? 0.5,
      interviewFloor: input.interviewFloor,
    },
    prioritizedSegments: prioritized as Stage41IcpArtifact['prioritizedSegments'],
    reserveBacklogSegmentIds: reserveId ? [reserveId] : [],
    totalTargetInterviews,
    executiveMemoMarkdown: `Top 5 ICP segments locked for discovery (${totalTargetInterviews} interviews). Reserve: ${reserveId || 'none'}.`,
  };

  const parsed = stage41IcpArtifactSchema.safeParse(artifact);
  if (!parsed.success) {
    return { ok: false, error: 'Failed to build Stage 4.1 artifact' };
  }
  return { ok: true, artifact: parsed.data };
}
