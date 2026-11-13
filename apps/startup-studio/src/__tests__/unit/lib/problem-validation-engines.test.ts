import { describe, expect, it } from 'vitest';
import { reallocateQuotaAfterKill } from '@/lib/problem-validation/board/reallocate-quota';
import {
  evaluateMomTestPass,
  hasInterviewSource,
} from '@/lib/problem-validation/board/quality-checklist';
import { computeBoardRollups } from '@/lib/problem-validation/board/rollups';
import { evaluateExitGate } from '@/lib/problem-validation/gate/exit-gate';
import type { FunnelMetrics, InterviewRecord } from '@/lib/problem-validation/artifacts/board-schema';

describe('hasInterviewSource', () => {
  it('accepts paste or upload ids', () => {
    expect(hasInterviewSource({ pastedText: 'notes', uploadIds: [] })).toBe(true);
    expect(hasInterviewSource({ pastedText: '', uploadIds: ['u1'] })).toBe(true);
    expect(hasInterviewSource({ pastedText: '  ', uploadIds: [] })).toBe(false);
  });
});

describe('evaluateMomTestPass', () => {
  const evidence = {
    meetingSummary: 'Summary',
    verifiablePastAction: 'Paid paralegals',
    workaroundTools: 'Excel',
    icpFit: 'strong' as const,
    hardCostUsd: 400,
    pitchLeakageHints: [],
  };

  const checklist = {
    talkRatioBand: 'under_35' as const,
    noPitchAttestation: true,
    hasQuantifiedPastAnchor: true,
    networkTypeRecorded: true,
  };

  it('fails without source', () => {
    const result = evaluateMomTestPass({
      source: { pastedText: '', uploadIds: [] },
      extractConfirmed: true,
      evidence,
      checklist,
    });
    expect(result.pass).toBe(false);
    expect(result.reason).toBe('MISSING_INTERVIEW_NOTES_OR_TRANSCRIPT');
  });

  it('fails without confirmed extract', () => {
    const result = evaluateMomTestPass({
      source: { pastedText: 'call notes', uploadIds: [] },
      extractConfirmed: false,
      checklist,
    });
    expect(result.pass).toBe(false);
    expect(result.reason).toBe('EXTRACT_NOT_CONFIRMED');
  });

  it('passes with source + confirmed evidence + checklist', () => {
    const result = evaluateMomTestPass({
      source: { pastedText: 'call notes', uploadIds: [] },
      extractConfirmed: true,
      evidence,
      checklist,
    });
    expect(result.pass).toBe(true);
  });

  it('fails on talk ratio over 50', () => {
    const result = evaluateMomTestPass({
      source: { pastedText: 'notes', uploadIds: [] },
      extractConfirmed: true,
      evidence,
      checklist: { ...checklist, talkRatioBand: 'over_50' },
    });
    expect(result.pass).toBe(false);
    expect(result.reason).toBe('FOUNDER_TALK_RATIO_OVER_50');
  });
});

describe('computeBoardRollups', () => {
  it('computes oon and strong pain among passed only', () => {
    const interviews: InterviewRecord[] = [
      {
        id: '1',
        experimentId: 'E1',
        segmentId: 'ICP-01',
        respondentAlias: 'A',
        networkType: 'cold_out_of_network',
        source: { pastedText: 'x', uploadIds: [] },
        extract: { status: 'confirmed' },
        evidence: {
          meetingSummary: 's',
          verifiablePastAction: 'p',
          workaroundTools: 'Excel',
          icpFit: 'strong',
          pitchLeakageHints: [],
        },
        artifactShared: true,
        artifactUploadIds: [],
        pilotOptIn: true,
        momTestPass: true,
      },
      {
        id: '2',
        experimentId: 'E1',
        segmentId: 'ICP-01',
        respondentAlias: 'B',
        networkType: 'warm',
        source: { pastedText: 'x', uploadIds: [] },
        extract: { status: 'confirmed' },
        evidence: {
          meetingSummary: 's',
          verifiablePastAction: 'p',
          workaroundTools: 'Excel',
          icpFit: 'weak',
          pitchLeakageHints: [],
        },
        artifactShared: false,
        artifactUploadIds: [],
        pilotOptIn: false,
        momTestPass: true,
      },
      {
        id: '3',
        experimentId: 'E2',
        segmentId: 'ICP-02',
        respondentAlias: 'C',
        networkType: 'cold_out_of_network',
        source: { pastedText: '', uploadIds: [] },
        extract: { status: 'pending' },
        artifactShared: false,
        artifactUploadIds: [],
        pilotOptIn: false,
        momTestPass: false,
        rejectionReason: 'MISSING_INTERVIEW_NOTES_OR_TRANSCRIPT',
      },
    ];

    const rollups = computeBoardRollups({ interviews });
    expect(rollups.callsCompleted).toBe(3);
    expect(rollups.passedMomTestCount).toBe(2);
    expect(rollups.outOfNetworkPassedCount).toBe(1);
    expect(rollups.outOfNetworkRatioPercent).toBe(50);
    expect(rollups.strongPainPercentAmongPassed).toBe(50);
    expect(rollups.artifactsSecuredCount).toBe(1);
    expect(rollups.pilotOptInCount).toBe(1);
  });
});

describe('reallocateQuotaAfterKill', () => {
  it('moves remaining quota to active experiments', () => {
    const funnel: FunnelMetrics[] = [
      {
        experimentId: 'E1',
        leadsContacted: 0,
        messagesSent: 0,
        opensCount: 0,
        repliesCount: 0,
        callsBooked: 0,
        callsHeld: 2,
        decision: 'in_progress',
        targetInterviewQuota: 8,
      },
      {
        experimentId: 'E2',
        leadsContacted: 0,
        messagesSent: 0,
        opensCount: 0,
        repliesCount: 0,
        callsBooked: 0,
        callsHeld: 0,
        decision: 'in_progress',
        targetInterviewQuota: 6,
      },
      {
        experimentId: 'E3',
        leadsContacted: 0,
        messagesSent: 0,
        opensCount: 0,
        repliesCount: 0,
        callsBooked: 0,
        callsHeld: 1,
        decision: 'kill_pivot',
        targetInterviewQuota: 5,
      },
    ];

    // Kill E3 which still has remaining 4 (5-1) — but already marked kill; reallocate from E1 kill instead
    const after = reallocateQuotaAfterKill(
      [
        { ...funnel[0], decision: 'in_progress', targetInterviewQuota: 8, callsHeld: 2 },
        { ...funnel[1] },
        {
          experimentId: 'E3',
          leadsContacted: 0,
          messagesSent: 0,
          opensCount: 0,
          repliesCount: 0,
          callsBooked: 0,
          callsHeld: 1,
          decision: 'in_progress',
          targetInterviewQuota: 5,
        },
      ],
      'E3',
    );

    const e3 = after.find((r) => r.experimentId === 'E3')!;
    const e1 = after.find((r) => r.experimentId === 'E1')!;
    const e2 = after.find((r) => r.experimentId === 'E2')!;
    expect(e3.decision).toBe('kill_pivot');
    expect(e3.targetInterviewQuota).toBe(1);
    expect((e1.targetInterviewQuota ?? 0) + (e2.targetInterviewQuota ?? 0)).toBe(8 + 6 + 4);
  });
});

describe('evaluateExitGate', () => {
  it('fails below interview floor (prod floor = 15)', () => {
    const result = evaluateExitGate({
      rollups: {
        callsCompleted: 14,
        passedMomTestCount: 14,
        rejectedCount: 0,
        outOfNetworkPassedCount: 10,
        outOfNetworkRatioPercent: 71.4,
        strongPainPercentAmongPassed: 80,
        artifactsSecuredCount: 3,
        pilotOptInCount: 10,
        disqualifiedSegmentIds: [],
      },
      frictions: [
        { id: '1', title: 'a', detail: 'a', switchingTrigger: 't', jtbdDimensions: [] },
        { id: '2', title: 'b', detail: 'b', switchingTrigger: 't', jtbdDimensions: [] },
        { id: '3', title: 'c', detail: 'c', switchingTrigger: 't', jtbdDimensions: [] },
      ],
      interviewFloor: 15,
      targetAcvFloorUsd: 10000,
      extractedAnnualLossUsd: 20000,
    });
    expect(result.passed).toBe(false);
    expect(result.criteria.find((c) => c.id === 'quality_gated_interviews')?.passed).toBe(false);
  });

  it('fails when fewer than 3 workflow artifacts', () => {
    const result = evaluateExitGate({
      rollups: {
        callsCompleted: 15,
        passedMomTestCount: 15,
        rejectedCount: 0,
        outOfNetworkPassedCount: 10,
        outOfNetworkRatioPercent: 66.7,
        strongPainPercentAmongPassed: 80,
        artifactsSecuredCount: 2,
        pilotOptInCount: 10,
        disqualifiedSegmentIds: [],
      },
      frictions: [
        { id: '1', title: 'a', detail: 'a', switchingTrigger: 't', jtbdDimensions: [] },
        { id: '2', title: 'b', detail: 'b', switchingTrigger: 't', jtbdDimensions: [] },
        { id: '3', title: 'c', detail: 'c', switchingTrigger: 't', jtbdDimensions: [] },
      ],
      interviewFloor: 15,
      targetAcvFloorUsd: 10000,
      founderConfirmedAnnualLossUsd: { min: 15000, max: 40000 },
    });
    expect(result.passed).toBe(false);
    expect(result.criteria.find((c) => c.id === 'artifacts')?.passed).toBe(false);
  });

  it('passes with ≥15 interviews and ≥3 workflow artifacts', () => {
    const result = evaluateExitGate({
      rollups: {
        callsCompleted: 15,
        passedMomTestCount: 15,
        rejectedCount: 0,
        outOfNetworkPassedCount: 10,
        outOfNetworkRatioPercent: 66.7,
        strongPainPercentAmongPassed: 80,
        artifactsSecuredCount: 3,
        pilotOptInCount: 10,
        disqualifiedSegmentIds: [],
      },
      frictions: [
        { id: '1', title: 'a', detail: 'a', switchingTrigger: 't', jtbdDimensions: [] },
        { id: '2', title: 'b', detail: 'b', switchingTrigger: 't', jtbdDimensions: [] },
        { id: '3', title: 'c', detail: 'c', switchingTrigger: 't', jtbdDimensions: [] },
      ],
      interviewFloor: 15,
      targetAcvFloorUsd: 10000,
      founderConfirmedAnnualLossUsd: { min: 15000, max: 40000 },
    });
    expect(result.passed).toBe(true);
    expect(result.criteria.find((c) => c.id === 'artifacts')?.passed).toBe(true);
  });
});
