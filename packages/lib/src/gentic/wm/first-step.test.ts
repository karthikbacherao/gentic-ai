import { describe, expect, it } from 'vitest';
import { getFirstWorkflowStep } from './first-step';

const baseGraph = {
  schemaVersion: 1 as const,
  compilerVersion: 'test',
  inputFormat: 'text' as const,
  steps: [
    { stepId: 'z', order: 2, kind: 'sequential' as const },
    { stepId: 'a', order: 0, kind: 'sequential' as const },
    { stepId: 'b', order: 1, kind: 'sequential' as const },
  ],
};

describe('getFirstWorkflowStep', () => {
  it('returns lowest-order step', () => {
    const s = getFirstWorkflowStep(baseGraph);
    expect(s?.stepId).toBe('a');
  });

  it('returns null for invalid graph', () => {
    expect(getFirstWorkflowStep({})).toBeNull();
    expect(getFirstWorkflowStep({ schemaVersion: 1, compilerVersion: 'x', inputFormat: 'text', steps: [] })).toBeNull();
  });
});
