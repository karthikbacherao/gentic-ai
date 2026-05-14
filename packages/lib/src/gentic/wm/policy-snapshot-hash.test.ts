import { describe, expect, it } from 'vitest';
import {
  compiledWorkflowGraphSchema,
  computePolicySnapshotHashFromCompiledGraph,
} from './compile-workflow-llm';

function minimalGraph(policy?: Record<string, unknown>) {
  return compiledWorkflowGraphSchema.parse({
    schemaVersion: 1,
    compilerVersion: 'wm-test-v0',
    inputFormat: 'text',
    steps: [{ stepId: 'a', order: 0, kind: 'sequential' as const }],
    ...(policy !== undefined ? { policySnapshot: policy } : {}),
  });
}

describe('computePolicySnapshotHashFromCompiledGraph', () => {
  it('is stable for default empty policy snapshot', () => {
    const a = minimalGraph();
    const b = minimalGraph();
    expect(a.policySnapshot).toEqual({});
    const h = computePolicySnapshotHashFromCompiledGraph(a);
    expect(h).toBe(computePolicySnapshotHashFromCompiledGraph(b));
    expect(h).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is insensitive to key order in policy snapshot objects', () => {
    const g1 = minimalGraph({ b: 1, a: 2 });
    const g2 = minimalGraph({ a: 2, b: 1 });
    expect(computePolicySnapshotHashFromCompiledGraph(g1)).toBe(
      computePolicySnapshotHashFromCompiledGraph(g2),
    );
  });
});
