import { describe, expect, it } from 'vitest';
import {
  claimedRsiAgentRunIds,
  isTerminalAgentRunStatus,
  resolveRsiAgentRun,
} from '@/lib/rsi/resolve-agent-run';
import type { StudioAgentRunRecord, StudioRsiReleaseRecord } from '@/lib/db';

function release(overrides: Partial<StudioRsiReleaseRecord> = {}): StudioRsiReleaseRecord {
  return {
    id: 'rel-2',
    tenantId: 't',
    userId: 'u',
    projectId: 'p',
    version: 2,
    status: 'running',
    featureKeys: ['feat-a'],
    releaseDocPath: 'docs/releases/v2-release.md',
    agentRunId: null,
    prUrl: null,
    error: null,
    startedAt: '2026-08-30T08:00:00.000Z',
    finishedAt: null,
    createdAt: '2026-08-30T08:00:00.000Z',
    updatedAt: '2026-08-30T08:00:00.000Z',
    ...overrides,
  };
}

function run(overrides: Partial<StudioAgentRunRecord> = {}): StudioAgentRunRecord {
  return {
    id: 'run-2',
    tenantId: 't',
    userId: 'u',
    projectId: 'p',
    stage: 'rsi_release',
    cursorAgentId: 'bc-78f4ab5d-7550-44cb-9a36-d54b822cde80',
    runId: 'run-cursor-2',
    status: 'finished',
    promptHash: null,
    error: null,
    prUrl: 'https://github.com/org/repo/pull/11',
    createdAt: '2026-08-30T08:05:00.000Z',
    updatedAt: '2026-08-30T08:45:00.000Z',
    ...overrides,
  };
}

describe('resolveRsiAgentRun', () => {
  it('prefers release.agentRunId when set', () => {
    const rel = release({ agentRunId: 'run-1' });
    const runs = [run({ id: 'run-1' }), run({ id: 'run-2' })];
    expect(resolveRsiAgentRun(rel, runs)?.id).toBe('run-1');
  });

  it('finds a finished rsi_release run when agentRunId is missing', () => {
    const rel = release({ agentRunId: null });
    const runs = [
      run({
        id: 'run-v1',
        status: 'finished',
        cursorAgentId: 'bc-v1-agent',
        createdAt: '2026-08-29T08:05:00.000Z',
      }),
      run({ id: 'run-v2', status: 'finished' }),
    ];
    const claimed = claimedRsiAgentRunIds([
      release({
        id: 'rel-1',
        version: 1,
        status: 'finished',
        agentRunId: 'run-v1',
        startedAt: '2026-08-29T08:00:00.000Z',
      }),
    ]);
    expect(resolveRsiAgentRun(rel, runs, claimed)?.id).toBe('run-v2');
  });

  it('ignores rsi_release runs that belong to another release', () => {
    const rel = release({ startedAt: '2026-08-30T08:00:00.000Z' });
    const runs = [run({ id: 'run-v1', createdAt: '2026-08-29T08:05:00.000Z' })];
    const claimed = claimedRsiAgentRunIds([
      release({
        id: 'rel-1',
        version: 1,
        agentRunId: 'run-v1',
        startedAt: '2026-08-29T08:00:00.000Z',
      }),
    ]);
    expect(resolveRsiAgentRun(rel, runs, claimed)).toBeUndefined();
  });

  it('detects terminal agent run statuses', () => {
    expect(isTerminalAgentRunStatus('finished')).toBe(true);
    expect(isTerminalAgentRunStatus('completed')).toBe(true);
    expect(isTerminalAgentRunStatus('error')).toBe(true);
    expect(isTerminalAgentRunStatus('running')).toBe(false);
  });
});
