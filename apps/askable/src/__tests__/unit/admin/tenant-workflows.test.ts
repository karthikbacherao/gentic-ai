import { describe, expect, it } from 'vitest';
import {
  filterTenantWorkflowDefinitions,
  isTenantWorkflowDefinition,
} from '@/lib/admin/tenant-workflows';

describe('tenant-workflows', () => {
  it('hides knowledge and system workflow definitions', () => {
    expect(isTenantWorkflowDefinition({ definitionKey: 'knowledge.ingest.page' })).toBe(false);
    expect(isTenantWorkflowDefinition({ definitionKey: 'knowledge.graph.reconstruct' })).toBe(false);
    expect(isTenantWorkflowDefinition({ definitionKey: 'agent-mem.events.ingest' })).toBe(false);
    expect(isTenantWorkflowDefinition({ definitionKey: 'tenant.lead-followup', workflowClass: 'TENANT' })).toBe(true);
    expect(isTenantWorkflowDefinition({ definitionKey: 'tenant.lead-followup', workflowClass: 'SYSTEM' })).toBe(false);
  });

  it('filters definition lists', () => {
    const filtered = filterTenantWorkflowDefinitions([
      { definitionKey: 'knowledge.ingest.page' },
      { definitionKey: 'tenant.lead-followup', workflowClass: 'TENANT' },
    ]);
    expect(filtered).toHaveLength(1);
    expect(filtered[0].definitionKey).toBe('tenant.lead-followup');
  });
});
