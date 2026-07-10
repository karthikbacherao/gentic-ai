import { describe, expect, it } from 'vitest';
import {
  buildSessionRequestBody,
  resolveSessionMintUrl,
} from './askable-ws-multi-session-mint';

describe('askable-ws-multi-session-mint (P4-T02)', () => {
  it('P4-U02: buildSessionRequestBody sets multimodal text mode fields', () => {
    const body = buildSessionRequestBody({
      siteId: 'agent-1',
      fingerprint: 'fp-1',
      interactionMode: 'text',
      layout: 'panel',
    });

    expect(body).toMatchObject({
      siteId: 'agent-1',
      fingerprint: 'fp-1',
      playground: {
        widgetType: 'askable-ws-multi',
        mode: 'live-api-text',
        layout: 'panel',
      },
    });
  });

  it('P4-U02: buildSessionRequestBody omits text mode for voice', () => {
    const body = buildSessionRequestBody({
      siteId: 'agent-1',
      fingerprint: 'fp-1',
      interactionMode: 'voice',
    });

    expect(body.playground).toMatchObject({
      widgetType: 'askable-ws-multi',
      layout: 'panel',
    });
    expect((body.playground as Record<string, unknown>).mode).toBeUndefined();
  });

  it('P4-I03: resolveSessionMintUrl prefers dashboard BFF endpoint', () => {
    expect(resolveSessionMintUrl('', '/api/gentic/admin/playground/ws-session')).toBe(
      '/api/gentic/admin/playground/ws-session',
    );
    expect(resolveSessionMintUrl('http://localhost:3000')).toBe(
      'http://localhost:3000/api/playground/ws-session',
    );
  });

  it('P4-I03: resolveSessionMintUrl accepts absolute session endpoint', () => {
    expect(resolveSessionMintUrl('', 'https://dashboard.test/api/gentic/admin/playground/ws-session')).toBe(
      'https://dashboard.test/api/gentic/admin/playground/ws-session',
    );
  });
});
