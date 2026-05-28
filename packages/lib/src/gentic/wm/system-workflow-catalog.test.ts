import { describe, expect, it } from 'vitest';
import { KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS } from './system-workflow-catalog';

describe('system-workflow-catalog', () => {
  it('lists known SYSTEM definition keys', () => {
    expect(KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS).toContain('agent-mem.events.ingest');
    expect(KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS).toContain('knowledge.ingest.file');
    expect(KNOWN_SYSTEM_WORKFLOW_DEFINITION_KEYS).toContain('knowledge.graph.project');
  });
});
