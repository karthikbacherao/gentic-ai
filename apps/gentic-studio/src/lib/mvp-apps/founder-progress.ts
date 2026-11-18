import type { PipelineStage } from '@/lib/constants';
import { PIPELINE_STAGES } from '@/lib/constants';

export type FounderMilestoneId =
  | 'workspace'
  | 'design'
  | 'plan'
  | 'build'
  | 'publish'
  | 'live';

export type FounderMilestone = {
  milestoneId: FounderMilestoneId;
  label: string;
  status: 'pending' | 'active' | 'done' | 'error';
  studioStage?: string;
};

const LABELS: Record<FounderMilestoneId, string> = {
  workspace: 'Setting up your app workspace',
  design: 'Designing the product shape',
  plan: 'Planning the build',
  build: 'Building your MVP',
  publish: 'Going live',
  live: 'Your MVP is live',
};

const ORDER: FounderMilestoneId[] = [
  'workspace',
  'design',
  'plan',
  'build',
  'publish',
  'live',
];

function milestoneForStage(stage: PipelineStage | 'ready'): FounderMilestoneId {
  if (stage === 'intake' || stage === 'scaffold') return 'workspace';
  if (stage === 'research' || stage === 'architecture' || stage === 'db_contract') {
    return 'design';
  }
  if (stage === 'build_plan' || stage === 'design_docs' || stage === 'test_specs') {
    return 'plan';
  }
  if (stage === 'implement') return 'build';
  if (stage === 'publish') return 'publish';
  return 'live';
}

export function mapFounderProgress(input: {
  stage: PipelineStage | 'ready';
  appUrl?: string | null;
  status?: string;
}): FounderMilestone[] {
  const live = Boolean(input.appUrl) || input.stage === 'ready';
  const activeId = live ? 'live' : milestoneForStage(input.stage);
  const activeIndex = ORDER.indexOf(activeId);

  return ORDER.map((milestoneId, index) => {
    let status: FounderMilestone['status'] = 'pending';
    if (live || index < activeIndex) status = 'done';
    else if (index === activeIndex) {
      status = input.status === 'error' || input.status === 'failed' ? 'error' : 'active';
      if (milestoneId === 'live' && live) status = 'done';
    }
    return {
      milestoneId,
      label: LABELS[milestoneId],
      status,
      studioStage: input.stage,
    };
  });
}

/** Dry-run: advance through PIPELINE_STAGES by elapsed time. */
export function dryRunStageFromElapsed(startedAtIso: string): {
  stage: PipelineStage | 'ready';
  appUrl?: string;
} {
  const started = Date.parse(startedAtIso) || Date.now();
  const elapsedSec = Math.max(0, (Date.now() - started) / 1000);
  const idx = Math.min(PIPELINE_STAGES.length, Math.floor(elapsedSec / 8));
  if (idx >= PIPELINE_STAGES.length) {
    return { stage: 'ready', appUrl: undefined };
  }
  return { stage: PIPELINE_STAGES[idx] };
}
