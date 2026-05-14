import { describe, expect, it } from 'vitest';
import {
  workflowCompletionEnvelopeSchema,
  workflowCompletionMessageSchema,
} from './workflow-completion-message';

const minimalMessage = {
  type: 'STEP_COMPLETED',
  tenantId: 'tenant-1',
  instanceId: 'inst-1',
  stepId: 's1',
  status: 'succeeded' as const,
};

describe('workflowCompletionMessageSchema', () => {
  it('accepts minimal STEP_COMPLETED', () => {
    const r = workflowCompletionMessageSchema.safeParse(minimalMessage);
    expect(r.success).toBe(true);
  });

  it('accepts optional payloadJson', () => {
    const r = workflowCompletionMessageSchema.safeParse({
      ...minimalMessage,
      payloadJson: { completionDedupeKey: 'k1', redisStreamId: '1-0' },
    });
    expect(r.success).toBe(true);
  });

  it('rejects invalid status enum', () => {
    const r = workflowCompletionMessageSchema.safeParse({
      ...minimalMessage,
      status: 'pending',
    } as unknown);
    expect(r.success).toBe(false);
  });

  it('rejects empty type', () => {
    const r = workflowCompletionMessageSchema.safeParse({
      ...minimalMessage,
      type: '',
    });
    expect(r.success).toBe(false);
  });
});

describe('workflowCompletionEnvelopeSchema', () => {
  it('requires schemaVersion 1', () => {
    const r = workflowCompletionEnvelopeSchema.safeParse({
      schemaVersion: 1,
      ...minimalMessage,
    });
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.schemaVersion).toBe(1);
  });

  it('rejects schemaVersion 2', () => {
    const r = workflowCompletionEnvelopeSchema.safeParse({
      schemaVersion: 2,
      ...minimalMessage,
    } as unknown);
    expect(r.success).toBe(false);
  });
});
