import { projectFactsFromRecord } from '@/lib/workspace-memory/project';
import { appendWorkspaceEvent } from '@/lib/workspace-memory/events';
import {
  PHASE1_MASTER_ARTIFACT_KEY,
  type Stage4FmfComplete,
} from './artifacts/stage4-schema';
import type { Phase1MasterResult } from './scoring/phase1-master';

export function buildPhase1LockedPayload(input: {
  stage4: Stage4FmfComplete;
  master: Phase1MasterResult;
  stageSummaries: {
    stage1: unknown;
    stage2: unknown;
    stage3: unknown;
  };
}) {
  return {
    phase_1_master: {
      status: 'COMPLETED_AND_LOCKED',
      stage_summaries: input.stageSummaries,
      stage_4_fmf_synthesis: {
        anchors: input.stage4.anchors,
        nfx: input.master.nfx,
        tier: input.master.tier,
        quadrant: input.master.matrix.quadrant,
        gate: input.master.gate,
        diagnostic_summary: input.master.diagnosticSummary,
      },
      phase_2_ideation_search_parameters: input.master.phase2,
      unlock_ideation: input.master.unlockIdeation,
    },
  };
}

export async function projectPhase1Facts(input: {
  tenantId: string;
  userId: string;
  master: Phase1MasterResult;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  const records = [
    { factKey: 'fmf.nfx_composite', namespace: 'fmf', value: input.master.nfx.composite },
    { factKey: 'fmf.percent', namespace: 'fmf', value: input.master.nfx.fmfPercent },
    { factKey: 'fmf.tier', namespace: 'fmf', value: input.master.tier },
    { factKey: 'fmf.quadrant', namespace: 'fmf', value: input.master.matrix.quadrant },
    { factKey: 'fmf.gate', namespace: 'fmf', value: input.master.gate },
    {
      factKey: 'gate.ideation_unlocked',
      namespace: 'gate',
      value: input.master.unlockIdeation,
    },
    {
      factKey: 'gate.phase2_search_boundary',
      namespace: 'gate',
      value: input.master.phase2.searchBoundary,
    },
  ];

  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    records,
    status: input.status,
    sourceArtifactKey: PHASE1_MASTER_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'gate_evaluated',
      payload: {
        artifactKey: PHASE1_MASTER_ARTIFACT_KEY,
        gate: input.master.gate,
        unlockIdeation: input.master.unlockIdeation,
        version: input.sourceVersion ?? 1,
      },
    });
  }
}
