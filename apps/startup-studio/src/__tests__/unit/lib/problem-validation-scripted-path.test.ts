/**
 * Scripted Phase 4 path: stub ICP → playbook → board evidence → JTBD → exit gate
 * with Hypothesis unlock gateway. Pure engine path (no HTTP / DB).
 * Interview floor temporarily 3 for testing.
 */
import { describe, expect, it } from 'vitest';
import type { InterviewRecord } from '@/lib/problem-validation/artifacts/board-schema';
import { phase4MasterSchema } from '@/lib/problem-validation/artifacts/phase4-master-schema';
import { evaluateMomTestPass } from '@/lib/problem-validation/board/quality-checklist';
import { computeBoardRollups } from '@/lib/problem-validation/board/rollups';
import { evaluateExitGate } from '@/lib/problem-validation/gate/exit-gate';
import {
  defaultQuotasForTop5,
  generateStubIcpCandidates,
  generateStubIcpHypotheses,
} from '@/lib/problem-validation/icp/generate-candidates';
import { buildLockedIcpArtifact } from '@/lib/problem-validation/icp/lock-from-draft';
import { generateStubPlaybook } from '@/lib/problem-validation/playbook/generate-playbook';
import { extractMomTestEvidenceStub } from '@/lib/problem-validation/extract/mom-test-evidence';
import { synthesizeJtbdFromInterviews } from '@/lib/problem-validation/synthesis/jtbd-from-interviews';
import { initBoardFromPlaybook } from '@/lib/problem-validation/board/init-from-playbook';

function makePassedInterview(
  index: number,
  experimentId: 'E1' | 'E2' | 'E3' | 'E4' | 'E5',
  segmentId: string,
): InterviewRecord {
  const sourceText = `Last quarter we paid $18,500 in rush fees and spent 12 hours on Excel rework for ${segmentId}. Used Yardi and PDF binders.`;
  const evidence = extractMomTestEvidenceStub({ sourceText, segmentId });
  const checklist = {
    talkRatioBand: 'under_35' as const,
    noPitchAttestation: true,
    hasQuantifiedPastAnchor: true,
    networkTypeRecorded: true,
  };
  const source = { pastedText: sourceText, uploadIds: [] as string[] };
  const gate = evaluateMomTestPass({
    source,
    extractConfirmed: true,
    evidence,
    checklist,
  });
  expect(gate.pass).toBe(true);

  return {
    id: `int_${index}`,
    experimentId,
    segmentId,
    respondentAlias: `R${index}`,
    networkType: index === 0 ? 'warm' : 'cold_out_of_network',
    source,
    extract: {
      status: 'confirmed',
      draft: evidence,
      confirmed: evidence,
      confirmedAt: new Date().toISOString(),
    },
    evidence: { ...evidence, icpFit: 'strong' },
    artifactShared: true,
    artifactUploadIds: [`upl_${index}`],
    pilotOptIn: true,
    qualityChecklist: checklist,
    momTestPass: true,
    nextStepNotes: 'Invite to pilot',
  };
}

describe('problem validation scripted path (Phase 3 unlock context → Phase 4 → Hypothesis gateway)', () => {
  it('locks ICP → playbook → 3 passed interviews → JTBD → exit gate UNLOCKS hypothesis', () => {
    const candidates = generateStubIcpCandidates({
      interviewFloor: 3,
      mandateOutOfNetworkMinRatio: 0.5,
      primaryHypothesisTitle: 'Manual lease abstraction pain',
      targetIcpHint: 'CRE operators',
      jtbdPainThemes: ['PDF to Excel rework'],
    });
    const rankedSegmentIds = candidates.map((c) => c.segmentId);
    const quotas = defaultQuotasForTop5(3);
    const quotasBySegmentId: Record<string, number> = {};
    rankedSegmentIds.slice(0, 5).forEach((id, i) => {
      quotasBySegmentId[id] = quotas[i];
    });
    const hypothesesBySegmentId = generateStubIcpHypotheses(
      candidates,
      rankedSegmentIds.slice(0, 5),
      { primaryHypothesisTitle: 'Manual lease abstraction pain' },
    );

    const icp = buildLockedIcpArtifact({
      draft: {
        step: 'hypotheses',
        candidates,
        rankedSegmentIds,
        quotasBySegmentId,
        reserveSegmentId: rankedSegmentIds[5],
        hypothesesBySegmentId,
      },
      interviewFloor: 3,
    });
    expect(icp.ok).toBe(true);
    if (!icp.ok) return;

    const playbook = generateStubPlaybook(icp.artifact);
    expect(playbook.experiments).toHaveLength(5);
    expect(playbook.experiments[0].momTestQuestions?.length).toBeGreaterThanOrEqual(3);

    const board = initBoardFromPlaybook({
      status: 'COMPLETED & LOCKED',
      schemaVersion: '4.2.0',
      icpRef: 'stage_4_1_icp_hypothesis_prioritization',
      totalPlannedOutreachLeads: playbook.totalPlannedOutreachLeads,
      totalTargetInterviews: playbook.totalTargetInterviews,
      experiments: playbook.experiments,
      antiBiasRules: [],
    });

    const interviews: InterviewRecord[] = [];
    for (let i = 0; i < 3; i++) {
      const exp = playbook.experiments[i % 5];
      interviews.push(makePassedInterview(i, exp.experimentId, exp.segmentId));
    }
    board.interviews = interviews;
    board.rollups = computeBoardRollups({ interviews, funnelByExperiment: board.funnelByExperiment });

    expect(board.rollups.passedMomTestCount).toBe(3);
    expect(board.rollups.outOfNetworkRatioPercent).toBeGreaterThan(50);
    expect(board.rollups.strongPainPercentAmongPassed).toBeGreaterThan(60);

    const synthesis = synthesizeJtbdFromInterviews(interviews);
    expect(synthesis.universalFrictionPoints.length).toBeGreaterThanOrEqual(3);

    const exit = evaluateExitGate({
      rollups: board.rollups,
      frictions: synthesis.universalFrictionPoints,
      interviewFloor: 3,
      targetAcvFloorUsd: 14500,
      extractedAnnualLossUsd: 18500 * 3,
      founderConfirmedAnnualLossUsd: { min: 18500, max: 45000 },
    });
    expect(exit.passed).toBe(true);

    const master = phase4MasterSchema.parse({
      status: 'COMPLETED & LOCKED',
      schemaVersion: '4.1.0',
      icpRef: 'stage_4_1_icp_hypothesis_prioritization',
      playbookRef: 'stage_4_2_discovery_experiment_playbook',
      boardRef: 'stage_4_3_validation_board_log',
      stageGateVerdict: {
        passed: true,
        criteria: exit.criteria,
        qualityGatedInterviews: board.rollups.passedMomTestCount,
        outOfNetworkRatioPercent: board.rollups.outOfNetworkRatioPercent,
        unpromptedPainConfirmationPercent: board.rollups.strongPainPercentAmongPassed,
        universalFrictionPointsCount: synthesis.universalFrictionPoints.length,
        workflowArtifactsSecured: board.rollups.artifactsSecuredCount,
      },
      validatedIcpBeachheads: icp.artifact.prioritizedSegments.slice(0, 3).map((s) => ({
        segmentId: s.segmentId,
        name: s.segmentName,
        painConfirmationPercent: 80,
        quantifiedStatusQuoLoss: '$18.5k+/yr',
        pilotOptInCount: 3,
      })),
      jtbdStatusQuoSynthesis: {
        primaryAlternatives: synthesis.primaryAlternatives,
        universalFrictionPoints: synthesis.universalFrictionPoints,
        fourForces: synthesis.fourForces,
        criticalAdoptionAnxiety: synthesis.criticalAdoptionAnxiety,
      },
      phase5Handoff: {
        unlockedPhase: 'PHASE_5_PROBLEM_SOLUTION_HYPOTHESIS_AND_LEAN_CANVAS',
        lockIdeTabRemainsActive: true,
        designPartnerWarmPoolSize: board.rollups.pilotOptInCount,
        mandatorySolutionGuardrails: ['Source-document citations'],
      },
      phase5Gateway: {
        status: 'UNLOCKED',
        nextPhase: 'hypothesis',
      },
      lockedAt: new Date().toISOString(),
    });

    expect(master.phase5Gateway).toEqual({
      status: 'UNLOCKED',
      nextPhase: 'hypothesis',
    });
    expect(master.phase5Handoff.lockIdeTabRemainsActive).toBe(true);
  });
});
