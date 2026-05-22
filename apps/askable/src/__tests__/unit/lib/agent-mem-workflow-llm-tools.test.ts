import { describe, expect, it, vi, beforeEach } from 'vitest';

const { dispatchMock } = vi.hoisted(() => ({
  dispatchMock: vi.fn(),
}));

vi.mock('@repo/integrations', () => ({
  createIntegrationPullSyncStack: () => ({
    toolDispatcher: { dispatch: dispatchMock },
  }),
}));

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi
    .fn()
    .mockResolvedValueOnce({
      candidates: [
        {
          content: {
            parts: [
              {
                functionCall: {
                  name: `crm.contacts.read`,
                  args: { limit: 5 },
                },
              },
            ],
          },
        },
      ],
    })
    .mockResolvedValueOnce({
      text: `Listed five contacts.`,
    }),
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class MockGoogleGenAI {
    models = { generateContent: generateContentMock };
  },
}));

import { completeAgentMemWorkflowLlmWithTools } from '@/lib/agent-mem-workflow-llm-tools';

describe('completeAgentMemWorkflowLlmWithTools', () => {
  beforeEach(() => {
    dispatchMock.mockReset();
    process.env.GEMINI_API_KEY = `test-key`;
    dispatchMock.mockResolvedValue({
      toolName: `crm.contacts.read`,
      opId: `crm.contacts.read`,
      connectionId: `conn-1`,
      profileContentHash: `h`,
      connectorVersion: `hubspot-crm@1.0.0`,
      result: { contacts: [] },
    });
  });

  it('dispatches integration tools then returns final text', async () => {
    const text = await completeAgentMemWorkflowLlmWithTools(
      {
        tenantId: `ten-1`,
        purpose: `wm_step`,
        userPrompt: `Read latest contacts`,
        maxOutputChars: 2000,
      },
      [
        {
          name: `crm.contacts.read`,
          description: `read`,
          parameters: { type: `object`, properties: {} },
        },
      ],
      {
        tenantId: `ten-1`,
        connectionId: `conn-1`,
        wmInstanceId: `inst-1`,
        wmStepId: `step-1`,
      },
    );
    expect(text).toContain(`Listed five`);
    expect(dispatchMock).toHaveBeenCalledWith(
      expect.objectContaining({
        tenantId: `ten-1`,
        toolName: `crm.contacts.read`,
        args: expect.objectContaining({ limit: 5, connectionId: `conn-1` }),
      }),
    );
  });
});
