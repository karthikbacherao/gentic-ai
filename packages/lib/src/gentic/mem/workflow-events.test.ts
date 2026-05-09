import { describe, expect, it } from 'vitest';
import { parseMemWorkflowEvent } from './workflow-events';

describe('parseMemWorkflowEvent', () => {
  it('accepts mem.link.upserted', () => {
    const v = parseMemWorkflowEvent({
      eventType: 'mem.link.upserted',
      tenantId: 't1',
      linkId: '550e8400-e29b-41d4-a716-446655440001',
      userId: 'u1',
      relationType: 'derived-from',
      fromNodeId: '550e8400-e29b-41d4-a716-446655440002',
      toNodeId: '550e8400-e29b-41d4-a716-446655440003',
      fromSpaceName: 'session:short-term',
      toSpaceName: 'session:short-term',
      weight: 0.5,
    });
    expect(v?.eventType).toBe('mem.link.upserted');
  });

  it('accepts mem.link.deleted', () => {
    const v = parseMemWorkflowEvent({
      eventType: 'mem.link.deleted',
      tenantId: 't1',
      linkId: '550e8400-e29b-41d4-a716-446655440011',
      userId: 'u1',
      relationType: 'derived-from',
      fromNodeId: '550e8400-e29b-41d4-a716-446655440012',
      toNodeId: '550e8400-e29b-41d4-a716-446655440013',
      fromSpaceName: 'session:short-term',
      toSpaceName: 'session:short-term',
    });
    expect(v?.eventType).toBe('mem.link.deleted');
  });

  it('accepts mem.node.updated', () => {
    const v = parseMemWorkflowEvent({
      eventType: 'mem.node.updated',
      tenantId: 't1',
      nodeId: '550e8400-e29b-41d4-a716-446655440020',
      userId: 'u1',
      spaceName: 'session:short-term',
      nodeType: 'raw_turn',
      schemaVersion: '1',
      reason: 'suppress',
      scores: { reinforcement: 0, suppression: 1 },
      suppressUntil: '2030-01-01T00:00:00.000Z',
    });
    expect(v?.eventType).toBe('mem.node.updated');
    if (v?.eventType === 'mem.node.updated') {
      expect(v.reason).toBe('suppress');
      expect(v.scores.suppression).toBe(1);
    }
  });
});
