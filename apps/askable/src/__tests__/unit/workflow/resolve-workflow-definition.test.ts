/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/workflow/workflow-manager-client', () => ({
  listTenantWorkflowDefinitions: vi.fn(async () => [
    { definitionKey: 'tenant.lead-followup', definitionVersion: '1.0.0', status: 'PUBLISHED' },
    { definitionKey: 'tenant.renewal-nudge', definitionVersion: '2.0.0', status: 'PUBLISHED' },
  ]),
}));

import { resolveWorkflowDefinitionForTask } from '@/lib/workflow/resolve-workflow-definition';

describe('resolveWorkflowDefinitionForTask', () => {
  it('resolves explicit definitionKey', async () => {
    const result = await resolveWorkflowDefinitionForTask('t1', {
      definitionKey: 'tenant.lead-followup',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.definition.definitionKey).toBe('tenant.lead-followup');
    }
  });

  it('matches task description to a single workflow', async () => {
    const result = await resolveWorkflowDefinitionForTask('t1', {
      taskDescription: 'Send lead followup email to the customer',
    });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.definition.definitionKey).toBe('tenant.lead-followup');
    }
  });

  it('fails when task is ambiguous', async () => {
    const result = await resolveWorkflowDefinitionForTask('t1', {
      taskDescription: 'tenant workflow',
    });
    expect(result.ok).toBe(false);
  });
});
