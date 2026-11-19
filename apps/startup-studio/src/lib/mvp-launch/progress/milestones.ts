import { mvpLaunchCopy } from '@/cms/mvp-launch';
import type {
  BuildProgressDraft,
  FounderMilestoneId,
  MvpBuildDraft,
} from '@/lib/mvp-launch/artifacts/schemas';

const ORDER: FounderMilestoneId[] = [
  'workspace',
  'design',
  'plan',
  'build',
  'publish',
  'live',
];

export function initialMilestones(): BuildProgressDraft['milestones'] {
  return ORDER.map((milestoneId) => ({
    milestoneId,
    label: mvpLaunchCopy.founderMilestones[milestoneId],
    status: 'pending' as const,
  }));
}

/** Dry-run: advance milestones based on elapsed time since build start. */
export function simulateDryRunProgress(build: MvpBuildDraft): BuildProgressDraft {
  const startedAt = build.startedAt ? Date.parse(build.startedAt) : Date.now();
  const elapsedSec = Math.max(0, (Date.now() - startedAt) / 1000);
  // ~20s per milestone (~2 min to live) so dry-run doesn't look "already done".
  const doneCount = Math.min(ORDER.length, Math.floor(elapsedSec / 20) + 1);
  const live = doneCount >= ORDER.length;
  const milestones = ORDER.map((milestoneId, index) => {
    let status: 'pending' | 'active' | 'done' = 'pending';
    if (index < doneCount - 1 || live) status = 'done';
    else if (index === doneCount - 1) status = live ? 'done' : 'active';
    return {
      milestoneId,
      label: mvpLaunchCopy.founderMilestones[milestoneId],
      status,
      studioStage: build.dryRun ? 'dry_run' : undefined,
    };
  });

  const slug = build.studioSlug || 'mvp-dry-run';
  return {
    milestones,
    appUrl: live
      ? build.appUrl || `https://example.com/dry-run/${slug}`
      : build.appUrl,
    technical: {
      lastMessage: live
        ? 'Dry-run publish complete'
        : `Dry-run advancing (${doneCount}/${ORDER.length})`,
      agentId: build.studioProjectId,
    },
    celebratedLiveAt: live ? new Date().toISOString() : undefined,
  };
}

export function isMvpLive(progress: BuildProgressDraft): boolean {
  return Boolean(
    progress.appUrl ||
      progress.milestones.some((m) => m.milestoneId === 'live' && m.status === 'done'),
  );
}
