/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  hasWorkflowDependencyErrors,
  validateWorkflowDependencies,
} from '@repo/lib/gentic/wm';

describe('validateWorkflowDependencies (askable integration)', () => {
  it('blocks CRM workflow when tenant has no CRM connection', () => {
    const graph = {
      schemaVersion: 1,
      compilerVersion: 'test',
      inputFormat: 'markdown',
      policySnapshot: {},
      inputSchema: { kind: 'text' },
      outputSchema: { kind: 'text' },
      steps: [
        {
          stepId: 'notify',
          order: 0,
          kind: 'sequential',
          title: 'Email team',
          agentId: 'askable.integration.email',
          task: { instructions: 'Send summary email' },
        },
      ],
    };

    const issues = validateWorkflowDependencies(graph, {
      connections: [{ id: 'crm-1', vendor: 'hubspot', status: 'ACTIVE', hasProfile: true }],
      collections: [],
    });

    expect(hasWorkflowDependencyErrors(issues)).toBe(true);
    expect(issues.some((i) => i.code === 'integration_connection_required')).toBe(true);
  });
});

describe('loadWorkflowDependencyContext', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('maps prisma rows into validation context', async () => {
    vi.doMock('@repo/database', () => ({
      default: {
        integrationConnection: {
          findMany: vi.fn().mockResolvedValue([
            {
              id: 'conn-1',
              vendor: 'hubspot',
              status: 'ACTIVE',
              profile: { id: 'prof-1' },
            },
          ]),
        },
        askbKnowledgeCollection: {
          findMany: vi.fn().mockResolvedValue([
            {
              id: 'col-1',
              key: 'default',
              publication: { sourceDocumentCount: 3, sourceChunkCount: 12 },
            },
          ]),
        },
      },
    }));

    const { loadWorkflowDependencyContext } = await import(
      '@/lib/admin/workflow-dependency-context'
    );
    const ctx = await loadWorkflowDependencyContext('tenant-a');

    expect(ctx.connections).toEqual([
      { id: 'conn-1', vendor: 'hubspot', status: 'ACTIVE', hasProfile: true },
    ]);
    expect(ctx.collections[0]).toMatchObject({
      id: 'col-1',
      key: 'default',
      sourceDocumentCount: 3,
      sourceChunkCount: 12,
    });
  });
});
