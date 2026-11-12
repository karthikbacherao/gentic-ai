import { appendWorkspaceEvent } from '@/lib/workspace-memory/events';
import { projectFactsFromRecord } from '@/lib/workspace-memory/project';
import type { BoundaryLocked } from '@/lib/ideation/artifacts/boundary-schema';
import type { FrameworkLocked } from '@/lib/ideation/artifacts/framework-schema';
import type { BacklogLocked } from '@/lib/ideation/artifacts/backlog-schema';
import type { TriageLocked } from '@/lib/ideation/artifacts/triage-schema';
import type { Phase2Master } from '@/lib/ideation/artifacts/phase2-master-schema';
import {
  BACKLOG_ARTIFACT_KEY,
} from '@/lib/ideation/artifacts/backlog-schema';
import { BOUNDARY_ARTIFACT_KEY } from '@/lib/ideation/artifacts/boundary-schema';
import { FRAMEWORK_ARTIFACT_KEY } from '@/lib/ideation/artifacts/framework-schema';
import { PHASE2_MASTER_ARTIFACT_KEY } from '@/lib/ideation/artifacts/phase2-master-schema';
import { TRIAGE_ARTIFACT_KEY } from '@/lib/ideation/artifacts/triage-schema';

export async function projectBoundaryFacts(input: {
  tenantId: string;
  userId: string;
  locked: BoundaryLocked;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: BOUNDARY_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'ideation.boundary',
        namespace: 'ideation',
        value: input.locked.opportunityGridSpec,
      },
      {
        factKey: 'ideation.search_boundary_unlocked',
        namespace: 'ideation',
        value: true,
      },
    ],
  });
}

export async function projectFrameworkFacts(input: {
  tenantId: string;
  userId: string;
  locked: FrameworkLocked;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: FRAMEWORK_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'ideation.framework',
        namespace: 'ideation',
        value: {
          selected: input.locked.selectedFramework,
          recommended: input.locked.agentRecommendedFramework,
          accepted: input.locked.recommendationAccepted,
        },
      },
    ],
  });
}

export async function projectBacklogFacts(input: {
  tenantId: string;
  userId: string;
  locked: BacklogLocked;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: BACKLOG_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'ideation.backlog_count',
        namespace: 'ideation',
        value: input.locked.ideas.length,
      },
    ],
  });
}

export async function projectTriageFacts(input: {
  tenantId: string;
  userId: string;
  locked: TriageLocked;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: TRIAGE_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'ideation.shortlist',
        namespace: 'ideation',
        value: input.locked.shortlistedIdeaIds,
      },
    ],
  });
}

export async function projectPhase2Facts(input: {
  tenantId: string;
  userId: string;
  locked: Phase2Master;
  status: 'draft' | 'committed';
  sourceVersion?: number;
}) {
  await projectFactsFromRecord({
    tenantId: input.tenantId,
    userId: input.userId,
    status: input.status,
    sourceArtifactKey: PHASE2_MASTER_ARTIFACT_KEY,
    sourceVersion: input.sourceVersion,
    records: [
      {
        factKey: 'ideation.hypotheses',
        namespace: 'ideation',
        value: input.locked.finalProblemHypotheses,
      },
      {
        factKey: 'gate.phase3.interview_target',
        namespace: 'gate',
        value: input.locked.phase3Gateway.interviewTargetCount,
      },
      {
        factKey: 'gate.phase3.tools',
        namespace: 'gate',
        value: input.locked.phase3Gateway.unlockedWorkspaceTools,
      },
      {
        factKey: 'gate.market_research_unlocked',
        namespace: 'gate',
        value: true,
      },
    ],
  });

  if (input.status === 'committed') {
    await appendWorkspaceEvent({
      tenantId: input.tenantId,
      userId: input.userId,
      eventType: 'phase2_locked',
      payload: {
        interviewTargetCount: input.locked.phase3Gateway.interviewTargetCount,
        hypothesisCount: input.locked.finalProblemHypotheses.length,
      },
    });
  }
}
