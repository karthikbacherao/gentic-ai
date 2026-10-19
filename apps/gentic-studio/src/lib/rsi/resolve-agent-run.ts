import { isPersistedCursorAgentId } from '@/lib/cursor/client';
import type { StudioAgentRunRecord, StudioRsiReleaseRecord } from '@/lib/db';

/** Slack before release.startedAt when matching agent runs (clock skew / row ordering). */
const RELEASE_START_SLACK_MS = 5 * 60 * 1000;

/**
 * Resolve the Cloud Agent run for an in-flight RSI release.
 * Handles orphan links when Studio timed out before persisting release.agentRunId,
 * and when the agent run row is already finished while the release is still open.
 */
export function resolveRsiAgentRun(
  release: StudioRsiReleaseRecord,
  runs: StudioAgentRunRecord[],
  claimedAgentRunIds: ReadonlySet<string> = new Set(),
): StudioAgentRunRecord | undefined {
  if (release.agentRunId) {
    const linked = runs.find((r) => r.id === release.agentRunId);
    if (linked) return linked;
  }

  const running = runs.find((r) => r.stage === 'rsi_release' && r.status === 'running');
  if (running) return running;

  const releaseStartMs = Date.parse(release.startedAt) - RELEASE_START_SLACK_MS;

  const candidates = runs
    .filter(
      (r) =>
        r.stage === 'rsi_release' &&
        isPersistedCursorAgentId(r.cursorAgentId) &&
        !claimedAgentRunIds.has(r.id) &&
        Date.parse(r.createdAt) >= releaseStartMs,
    )
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  return candidates[0];
}

export function claimedRsiAgentRunIds(
  releases: StudioRsiReleaseRecord[],
  exceptReleaseId?: string,
): Set<string> {
  const claimed = new Set<string>();
  for (const r of releases) {
    if (r.id === exceptReleaseId || !r.agentRunId) continue;
    claimed.add(r.agentRunId);
  }
  return claimed;
}

export function isTerminalAgentRunStatus(status: string): boolean {
  return status === 'finished' || status === 'completed' || status === 'error';
}
