import { describe, expect, it } from 'vitest';
import type { WorkflowCompletionEnvelope } from '@repo/lib/gentic/wm';
import { classifyRedisCompletionEnvelope } from '@/lib/wm-apply-completion';

function env(partial: Partial<WorkflowCompletionEnvelope>): WorkflowCompletionEnvelope {
  return {
    schemaVersion: 1,
    type: 'STEP_COMPLETED',
    tenantId: 't',
    instanceId: 'i',
    ...partial,
  } as WorkflowCompletionEnvelope;
}

describe('classifyRedisCompletionEnvelope', () => {
  it('skips ORCHESTRATOR_WAKE', () => {
    expect(classifyRedisCompletionEnvelope(env({ type: 'ORCHESTRATOR_WAKE' }))).toBe('skip_wake');
  });

  it('skips http fan-out echo', () => {
    expect(
      classifyRedisCompletionEnvelope(
        env({
          type: 'STEP_COMPLETED',
          payloadJson: { source: 'workflow-manager-http-ingest' },
        }),
      ),
    ).toBe('skip_http_echo');
  });

  it('persists normal executor completion', () => {
    expect(classifyRedisCompletionEnvelope(env({ type: 'STEP_SHARD_COMPLETED', stepId: 's' }))).toBe('persist');
  });
});
