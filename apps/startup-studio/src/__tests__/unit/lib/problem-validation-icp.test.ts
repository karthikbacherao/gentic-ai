import { describe, expect, it } from 'vitest';
import {
  defaultQuotasForTop5,
  generateStubIcpCandidates,
  generateStubIcpHypotheses,
} from '@/lib/problem-validation/icp/generate-candidates';
import { buildLockedIcpArtifact } from '@/lib/problem-validation/icp/lock-from-draft';

describe('generateStubIcpCandidates', () => {
  it('returns 6 personas with sales-ready definition fields', () => {
    const candidates = generateStubIcpCandidates({
      interviewFloor: 15,
      mandateOutOfNetworkMinRatio: 0.5,
      primaryHypothesisTitle: 'Lease abstraction pain',
      targetIcpHint: 'CRE asset managers',
      jtbdPainThemes: ['manual PDF work'],
    });
    expect(candidates).toHaveLength(6);
    expect(candidates[0].segmentId).toBe('ICP-01');
    expect(candidates[0].strictDefinition.length).toBeGreaterThan(20);
    expect(candidates[0].buyingCenterMapping).toBeTruthy();
    expect(candidates[5].segmentId).toBe('ICP-06');
  });
});

describe('buildLockedIcpArtifact', () => {
  it('locks Top 5 with quotas, hypotheses, and reserve', () => {
    const candidates = generateStubIcpCandidates({
      interviewFloor: 15,
      mandateOutOfNetworkMinRatio: 0.5,
      jtbdPainThemes: [],
    });
    const rankedSegmentIds = candidates.map((c) => c.segmentId);
    const quotas = defaultQuotasForTop5(15);
    const quotasBySegmentId: Record<string, number> = {};
    rankedSegmentIds.slice(0, 5).forEach((id, i) => {
      quotasBySegmentId[id] = quotas[i];
    });
    const hypothesesBySegmentId = generateStubIcpHypotheses(
      candidates,
      rankedSegmentIds.slice(0, 5),
    );

    const result = buildLockedIcpArtifact({
      draft: {
        step: 'hypotheses',
        candidates,
        rankedSegmentIds,
        quotasBySegmentId,
        reserveSegmentId: rankedSegmentIds[5],
        hypothesesBySegmentId,
      },
      interviewFloor: 15,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.artifact.prioritizedSegments).toHaveLength(5);
    expect(result.artifact.prioritizedSegments[0].experimentId).toBe('E1');
    expect(result.artifact.prioritizedSegments[0].hypothesis.h1).toBeTruthy();
    expect(result.artifact.reserveBacklogSegmentIds).toEqual(['ICP-06']);
    expect(result.artifact.totalTargetInterviews).toBeGreaterThanOrEqual(15);
  });

  it('rejects lock without hypotheses', () => {
    const candidates = generateStubIcpCandidates({
      interviewFloor: 15,
      mandateOutOfNetworkMinRatio: 0.5,
      jtbdPainThemes: [],
    });
    const rankedSegmentIds = candidates.map((c) => c.segmentId);
    const result = buildLockedIcpArtifact({
      draft: {
        step: 'personas',
        candidates,
        rankedSegmentIds,
        quotasBySegmentId: {
          'ICP-01': 3,
          'ICP-02': 3,
          'ICP-03': 3,
          'ICP-04': 3,
          'ICP-05': 3,
        },
        reserveSegmentId: 'ICP-06',
        hypothesesBySegmentId: {},
      },
      interviewFloor: 15,
    });
    expect(result.ok).toBe(false);
  });
});
