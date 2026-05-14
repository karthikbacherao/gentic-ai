import { describe, expect, it } from 'vitest';
import { getNextStepAfter, getOrderedStepsFromGraph, getWorkflowStepById } from './graph-nav';

const graph = {
  schemaVersion: 1 as const,
  compilerVersion: 'test',
  inputFormat: 'text' as const,
  steps: [
    { stepId: 's0', order: 0, kind: 'sequential' as const },
    {
      stepId: 'map1',
      order: 1,
      kind: 'parallelMap' as const,
      parallelMap: { maxShards: 3, joinPolicy: 'all_succeeded' as const },
    },
    { stepId: 's2', order: 2, kind: 'sequential' as const },
  ],
};

describe('graph-nav', () => {
  it('getOrderedStepsFromGraph sorts by order', () => {
    const steps = getOrderedStepsFromGraph(graph);
    expect(steps?.map((s) => s.stepId)).toEqual(['s0', 'map1', 's2']);
  });

  it('getNextStepAfter returns following step', () => {
    expect(getNextStepAfter(graph, 's0')?.stepId).toBe('map1');
    expect(getNextStepAfter(graph, 'map1')?.stepId).toBe('s2');
    expect(getNextStepAfter(graph, 's2')).toBeNull();
  });

  it('getNextStepAfter returns null for unknown step', () => {
    expect(getNextStepAfter(graph, 'missing')).toBeNull();
  });

  it('getWorkflowStepById finds step without requiring sort', () => {
    const s = getWorkflowStepById(graph, 'map1');
    expect(s?.kind).toBe('parallelMap');
    expect(s?.parallelMap?.maxShards).toBe(3);
  });

  it('getOrderedStepsFromGraph returns null for invalid', () => {
    expect(getOrderedStepsFromGraph(null)).toBeNull();
  });
});
