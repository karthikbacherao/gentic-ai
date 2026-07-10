/**
 * Integration tests — dashboard ws-multi widget session mint path (P4-I03).
 */

import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import {
  createAskableWsMultiSession,
  resolveSessionMintUrl,
} from '@repo/lib/widget/askable-ws-multi-session-mint';
import { playgroundWsMultiSessionEndpoint } from '@/lib/gentic/playground/ws-multi-feature-flag';

describe('dashboard ws-multi widget session mint integration (P4-I03)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    fetchMock.mockResolvedValue(
      Response.json({
        wsUrl: 'ws://askable.test/api/voice/ws?sessionId=widget_session_1',
        sessionId: 'widget_session_1',
        qualifier: 'live-api-multimodal',
      }),
    );
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('P4-I03: widget mint uses dashboard BFF endpoint with auth headers', async () => {
    const session = await createAskableWsMultiSession({
      siteId: 'agent-1',
      fingerprint: 'widget_fp',
      interactionMode: 'text',
      sessionEndpoint: playgroundWsMultiSessionEndpoint,
      sessionMintHeaders: {
        Authorization: 'Bearer operator-token',
      },
    });

    expect(session.sessionId).toBe('widget_session_1');
    expect(resolveSessionMintUrl('', playgroundWsMultiSessionEndpoint)).toBe(
      playgroundWsMultiSessionEndpoint,
    );

    expect(fetchMock).toHaveBeenCalledWith(
      playgroundWsMultiSessionEndpoint,
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer operator-token',
          'Content-Type': 'application/json',
        }),
      }),
    );

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.playground).toMatchObject({
      widgetType: 'askable-ws-multi',
      mode: 'live-api-text',
    });
  });
});
