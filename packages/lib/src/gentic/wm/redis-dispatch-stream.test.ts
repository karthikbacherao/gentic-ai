import { describe, expect, it } from 'vitest';
import {
  WM_DISPATCH_STREAM_KEY,
  buildWorkflowStepDispatchPayload,
  workflowDispatchPayloadSchema,
  wmDispatchExtrasFromCompiledStep,
  wmDispatchParallelMapSyntheticShardDedupeKey,
  wmDispatchSequentialCompletionDedupeKey,
} from './redis-dispatch-stream';

describe('wmDispatchSequentialCompletionDedupeKey', () => {
  it('prefixes redis stream entry id', () => {
    expect(wmDispatchSequentialCompletionDedupeKey('1747123456789-0')).toBe(
      'wm-dispatch-seq:1747123456789-0',
    );
  });

  it('is stable for empty id string', () => {
    expect(wmDispatchSequentialCompletionDedupeKey('')).toBe('wm-dispatch-seq:');
  });
});

describe('buildWorkflowStepDispatchPayload', () => {
  const base = {
    tenantId: 'tenant-a',
    instanceId: 'inst-1',
    definitionKey: 'mem.ingest',
    definitionVersion: 'v1',
    policySnapshotHash: '',
    workflowClass: 'TENANT' as const,
    stepId: 'step_fetch',
    stepOrder: 0,
    stepKind: 'sequential' as const,
  };

  it('fills workflowInstanceId, default taskId, default executor, empty policy refs', () => {
    const p = buildWorkflowStepDispatchPayload(base);
    expect(p.workflowInstanceId).toBe('inst-1');
    expect(p.taskId).toBe('inst-1:step_fetch');
    expect(p.executorAgentId).toBe('gentic:wm:step-executor:v1');
    expect(p.policySnapshotRefs).toEqual(['wm:policy:empty:v1']);
    expect(p.knowledgeSourceScope).toEqual({ tenantId: 'tenant-a' });
    expect(p.stepKind).toBe('sequential');
  });

  it('uses policySnapshotHash when non-empty', () => {
    const p = buildWorkflowStepDispatchPayload({
      ...base,
      policySnapshotHash: '  abc123  ',
    });
    expect(p.policySnapshotRefs).toEqual(['wm:policySnapshotHash:abc123']);
  });

  it('respects explicit taskId and executorAgentId', () => {
    const p = buildWorkflowStepDispatchPayload({
      ...base,
      taskId: 'custom-task',
      executorAgentId: 'custom:executor:v1',
    });
    expect(p.taskId).toBe('custom-task');
    expect(p.executorAgentId).toBe('custom:executor:v1');
  });

  it('includes allowedCollections on knowledgeSourceScope when provided', () => {
    const p = buildWorkflowStepDispatchPayload({
      ...base,
      allowedCollections: ['c1', 'c2'],
    });
    expect(p.knowledgeSourceScope).toEqual({
      tenantId: 'tenant-a',
      allowedCollections: ['c1', 'c2'],
    });
  });

  it('drops null userId', () => {
    const p = buildWorkflowStepDispatchPayload({
      ...base,
      userId: null,
    });
    expect(p.userId).toBeUndefined();
  });

  it('includes inputPayloadJson when provided', () => {
    const p = buildWorkflowStepDispatchPayload({
      ...base,
      inputPayloadJson: { email: 'a@b.com', phone: '+1' },
    });
    expect(p.inputPayloadJson).toEqual({ email: 'a@b.com', phone: '+1' });
  });

  it('includes D1.2 agentId, task, knowledgeScope when provided', () => {
    const p = buildWorkflowStepDispatchPayload({
      ...base,
      agentId: 'askable.generic',
      task: { instructions: 'Run step' },
      knowledgeScope: { allowedCollections: ['c1'] },
    });
    expect(p.agentId).toBe('askable.generic');
    expect(p.task?.instructions).toBe('Run step');
    expect(p.knowledgeScope?.allowedCollections).toEqual(['c1']);
    expect(p.knowledgeSourceScope.allowedCollections).toEqual(['c1']);
  });

  it('rejects agentId without task', () => {
    expect(() =>
      buildWorkflowStepDispatchPayload({
        ...base,
        agentId: 'askable.generic',
      }),
    ).toThrow();
  });

  it('wmDispatchExtrasFromCompiledStep maps agent fields', () => {
    const extras = wmDispatchExtrasFromCompiledStep({
      stepId: 'x',
      order: 0,
      kind: 'sequential',
      agentId: 'askable.generic',
      task: { instructions: 'Go' },
      knowledgeScope: { allowedCollections: ['a', 'b'] },
    });
    const p = buildWorkflowStepDispatchPayload({ ...base, ...extras });
    expect(p.agentId).toBe('askable.generic');
    expect(p.knowledgeSourceScope.allowedCollections).toEqual(['a', 'b']);
  });
});

describe('workflowDispatchPayloadSchema', () => {
  it('accepts a minimal valid sequential payload', () => {
    const raw = buildWorkflowStepDispatchPayload({
      tenantId: 't',
      instanceId: 'i',
      definitionKey: 'k',
      definitionVersion: '1',
      policySnapshotHash: '',
      workflowClass: 'SYSTEM',
      stepId: 's',
      stepOrder: 0,
      stepKind: 'sequential',
    });
    const parsed = workflowDispatchPayloadSchema.safeParse(raw);
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid stepKind', () => {
    const ok = buildWorkflowStepDispatchPayload({
      tenantId: 't',
      instanceId: 'i',
      definitionKey: 'k',
      definitionVersion: '1',
      policySnapshotHash: '',
      workflowClass: 'SYSTEM',
      stepId: 's',
      stepOrder: 0,
      stepKind: 'sequential',
    });
    const parsed = workflowDispatchPayloadSchema.safeParse({ ...ok, stepKind: 'unknown' } as unknown);
    expect(parsed.success).toBe(false);
  });
});

describe('WM_DISPATCH_STREAM_KEY', () => {
  it('matches WM spec stream name', () => {
    expect(WM_DISPATCH_STREAM_KEY).toBe('askable:wm:dispatch:v1');
  });
});

describe('wmDispatchParallelMapSyntheticShardDedupeKey', () => {
  it('prefixes dispatch id and shard id', () => {
    expect(wmDispatchParallelMapSyntheticShardDedupeKey('1-0', 'synthetic-0')).toBe(
      'wm-dispatch-pmap-synth:1-0:synthetic-0',
    );
  });
});
