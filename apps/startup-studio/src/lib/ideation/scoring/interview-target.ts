import { DEFAULT_INTERVIEW_TARGET } from '@/lib/ideation/artifacts/keys';

type InterviewSignals = {
  gate?: 'green' | 'yellow' | 'red' | string;
  competencyGaps?: string[];
  unlockIdeation?: boolean;
};

/**
 * Baseline 3 interviews for Validation handoff.
 * Raise when Founder Fit / Phase 1 signals warrant more discovery.
 */
export function resolveInterviewTargetCount(signals: InterviewSignals = {}): number {
  let target = DEFAULT_INTERVIEW_TARGET;
  if (signals.gate === 'yellow') target = Math.max(target, 5);
  if (signals.competencyGaps?.includes('gtm')) target = Math.max(target, 5);
  if (signals.gate === 'yellow' && signals.competencyGaps?.includes('gtm')) {
    target = Math.max(target, 8);
  }
  return target;
}
