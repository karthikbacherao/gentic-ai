/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it } from 'vitest';
import {
  buildWorkflowTools,
  WORKFLOW_TOOL_NAMES,
} from '@/lib/workflow/gemini-workflow-tools';
import type { SessionInfo } from '@/lib/websocket/protocols/types';

const baseSession: SessionInfo = {
  sessionId: 'sess-1',
  siteId: 'agent-1',
  fingerprint: 'fp-1',
  tenantId: 'tenant-1',
  systemPrompt: 'test',
  apiKey: 'key',
  model: 'models/test',
  language: 'en',
};

describe('buildWorkflowTools', () => {
  it('returns workflow tool declarations when enabled with tenantId', () => {
    const tools = buildWorkflowTools({ ...baseSession, enableWorkflowTools: true });
    expect(tools).toBeDefined();
    const names = tools!.flatMap((t) =>
      (t.functionDeclarations as Array<{ name: string }>).map((fd) => fd.name),
    );
    expect(names).toContain('start_workflow');
    expect(names).toContain('schedule_workflow');
    expect(names).toContain('list_scheduled_tasks');
    for (const name of names) {
      expect(WORKFLOW_TOOL_NAMES.has(name)).toBe(true);
    }
  });

  it('returns undefined when workflow tools disabled', () => {
    expect(buildWorkflowTools({ ...baseSession, enableWorkflowTools: false })).toBeUndefined();
  });

  it('returns undefined without tenantId', () => {
    expect(
      buildWorkflowTools({
        ...baseSession,
        tenantId: undefined,
        enableWorkflowTools: true,
      }),
    ).toBeUndefined();
  });
});
