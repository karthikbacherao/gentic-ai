/**
 * Integration tests — dashboard multimodal prompt parity via internal mint (P4-I02).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { checkQuota } from '@/lib/redis';
import { validateOrigin } from '@/lib/db/agentConfig';
import { getConnectionPathAgentConfig } from '@/lib/db/connection-path-agent-config';
import { buildMultimodalSessionSystemPrompt } from '@/lib/user-section/build-multimodal-session-prompt';
import { storeSession } from '@/lib/websocket/session-storage';

vi.mock('@/lib/redis', () => ({
  checkQuota: vi.fn(),
  incrementQuota: vi.fn(),
}));

vi.mock('@/lib/db/agentConfig', () => ({
  getResolvedVoiceName: vi.fn(() => 'Orus'),
  validateOrigin: vi.fn(),
}));

vi.mock('@/lib/db/connection-path-agent-config', () => ({
  getConnectionPathAgentConfig: vi.fn(),
}));

vi.mock('@/lib/user-section/build-voice-session-prompt', () => ({
  buildVoiceSessionSystemPrompt: vi.fn(() => Promise.resolve('VOICE_PROMPT')),
}));

vi.mock('@/lib/user-section/build-multimodal-session-prompt', () => ({
  buildMultimodalSessionSystemPrompt: vi.fn(() => Promise.resolve('MULTIMODAL_PROMPT')),
}));

vi.mock('@/lib/conversation-summary', () => ({
  storeLiveChatSessionMarker: vi.fn(() => Promise.resolve()),
}));

vi.mock('@/lib/jwt', () => ({
  generateWebSocketToken: vi.fn(() => 'jwt-token'),
}));

vi.mock('@/lib/websocket/session-storage', () => ({
  storeSession: vi.fn(),
}));

function buildInternalDashboardRequest(body: Record<string, unknown>) {
  return {
    headers: {
      get: (name: string) => {
        const key = name.toLowerCase();
        if (key === 'host') return 'askable.test';
        if (key === 'x-askable-internal-token') return 'dashboard-internal-token';
        if (key === 'x-askable-session-source') return 'dashboard';
        if (key === 'x-askable-dashboard-tenant-id') return 'gentic-user-1';
        return null;
      },
    },
    json: async () => body,
  } as any;
}

describe('playground ws-session dashboard internal mint integration (P4-I02)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    process.env = {
      ...originalEnv,
      GOOGLE_GENERATIVE_AI_API_KEY: 'test-api-key',
      ASKABLE_INTERNAL_SERVICE_TOKEN: 'dashboard-internal-token',
    };

    vi.mocked(getConnectionPathAgentConfig).mockResolvedValue({
      tenantId: 'gentic-user-1',
      userId: 'user-1',
      systemPrompt: 'PROMPT',
      languageCode: 'en',
      allowedDomains: ['dashboard.test'],
      collectDataEnabled: false,
      enableEcommerce: false,
      enableHandoff: false,
      widgetUi: {},
    } as any);
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.resetModules();
  });

  it('P4-I02: dashboard internal mint stores multimodal session with dashboard prompt source', async () => {
    const { POST } = await import('@/app/api/playground/ws-session/route');

    const response = await POST(
      buildInternalDashboardRequest({
        siteId: 'agent-dashboard-1',
        fingerprint: 'dash_fp_integration',
        playground: {
          widgetType: 'askable-ws-multi',
          mode: 'live-api-text',
        },
      }),
    );

    const data = await response.json();
    expect(response.status).toBe(200);
    expect(validateOrigin).not.toHaveBeenCalled();
    expect(checkQuota).not.toHaveBeenCalled();
    expect(buildMultimodalSessionSystemPrompt).toHaveBeenCalledWith(
      expect.objectContaining({
        siteId: 'agent-dashboard-1',
        mergeCtx: expect.objectContaining({ source: 'dashboard' }),
      }),
    );
    expect(storeSession).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        qualifier: 'live-api-multimodal',
        widgetType: 'askable-ws-multi',
        systemPrompt: 'MULTIMODAL_PROMPT',
      }),
    );
    expect(data.qualifier).toBe('live-api-multimodal');
    expect(data.widgetType).toBe('askable-ws-multi');
  });
});
