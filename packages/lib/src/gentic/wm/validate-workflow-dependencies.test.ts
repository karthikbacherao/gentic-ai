/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it } from 'vitest';
import {
  hasWorkflowDependencyErrors,
  validateWorkflowDependencies,
  type WorkflowDependencyContext,
} from './validate-workflow-dependencies';

const baseGraph = {
  schemaVersion: 1,
  compilerVersion: 'test',
  inputFormat: 'markdown',
  policySnapshot: {},
  inputSchema: { kind: 'text' },
  outputSchema: { kind: 'text' },
  steps: [
    {
      stepId: 'crm_step',
      order: 0,
      kind: 'sequential',
      title: 'List CRM contacts',
      agentId: 'askable.integration.crm',
      task: { instructions: 'List contacts' },
    },
  ],
};

const emptyCtx: WorkflowDependencyContext = {
  connections: [],
  collections: [],
};

describe('validateWorkflowDependencies', () => {
  it('flags missing CRM connection on integration step', () => {
    const issues = validateWorkflowDependencies(baseGraph, emptyCtx);
    expect(hasWorkflowDependencyErrors(issues)).toBe(true);
    expect(issues[0]?.code).toBe('integration_connection_required');
  });

  it('accepts step when single eligible CRM connection exists', () => {
    const issues = validateWorkflowDependencies(baseGraph, {
      connections: [
        {
          id: 'conn-1',
          vendor: 'hubspot',
          status: 'ACTIVE',
          hasProfile: true,
        },
      ],
      collections: [],
    });
    expect(issues).toEqual([]);
  });

  it('requires connectionId when multiple CRM connections match', () => {
    const issues = validateWorkflowDependencies(baseGraph, {
      connections: [
        { id: 'a', vendor: 'hubspot', status: 'ACTIVE', hasProfile: true },
        { id: 'b', vendor: 'zoho', status: 'ACTIVE', hasProfile: true },
      ],
      collections: [],
    });
    expect(issues.some((i) => i.code === 'connection_id_ambiguous')).toBe(true);
  });

  it('validates explicit connectionId belongs to tenant', () => {
    const graph = {
      ...baseGraph,
      steps: [
        {
          ...baseGraph.steps[0],
          stepConfig: { connectionId: 'missing' },
        },
      ],
    };
    const issues = validateWorkflowDependencies(graph, {
      connections: [{ id: 'other', vendor: 'hubspot', status: 'ACTIVE', hasProfile: true }],
      collections: [],
    });
    expect(issues.some((i) => i.code === 'connection_not_found')).toBe(true);
  });

  it('flags empty knowledge collection', () => {
    const graph = {
      ...baseGraph,
      steps: [
        {
          stepId: 'kg_step',
          order: 0,
          kind: 'sequential',
          title: 'Query customers',
          agentId: 'askable.qna',
          task: { instructions: 'Find top customers' },
          knowledgeScope: { allowedCollections: ['customers'] },
        },
      ],
    };
    const issues = validateWorkflowDependencies(graph, {
      connections: [],
      collections: [{ id: 'col-1', key: 'customers', sourceDocumentCount: 0, sourceChunkCount: 0 }],
    });
    expect(issues.some((i) => i.code === 'knowledge_collection_empty')).toBe(true);
  });

  it('passes when knowledge collection has indexed chunks', () => {
    const graph = {
      ...baseGraph,
      steps: [
        {
          stepId: 'kg_step',
          order: 0,
          kind: 'sequential',
          title: 'Query customers',
          agentId: 'askable.qna',
          task: { instructions: 'Find top customers' },
          knowledgeScope: { allowedCollections: ['customers'] },
        },
      ],
    };
    const issues = validateWorkflowDependencies(graph, {
      connections: [],
      collections: [{ id: 'col-1', key: 'customers', sourceDocumentCount: 2, sourceChunkCount: 10 }],
    });
    expect(issues).toEqual([]);
  });
});
