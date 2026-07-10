import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mockBuildSessionReplay = vi.fn();

vi.mock('@/lib/multimodal/session-replay', () => ({
  buildSessionReplay: (...args: unknown[]) => mockBuildSessionReplay(...args),
}));

vi.mock('@/lib/integrations/admin-session', () => ({
  resolveAdminSession: vi.fn(),
}));

import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { GET } from '@/app/api/askable/admin/sessions/[sessionId]/replay/route';
import { redactReplayPayload } from '@/lib/multimodal/multimodal-session-events';

describe('session replay API (P5-U03)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns replay payload for authorized admin session', async () => {
    vi.mocked(resolveAdminSession).mockResolvedValue({
      userId: 'user-1',
      email: 'op@gentic.in',
      tenantId: 'gentic-1',
      role: 'admin',
    });
    mockBuildSessionReplay.mockResolvedValue({
      sessionId: 'sess_1',
      agentId: 'agent_1',
      summary: null,
      liveMarker: null,
      events: [
        {
          ts: 1,
          type: 'attachment_accepted',
          payload: {
            attachmentId: 'att_1',
            fileName: 'scan.png',
            mimeType: 'image/png',
            sizeBytes: 42,
          },
        },
      ],
      attachmentMetadata: [
        { attachmentId: 'att_1', fileName: 'scan.png', mimeType: 'image/png', sizeBytes: 42 },
      ],
    });

    const response = await GET(
      new NextRequest('http://localhost/api/askable/admin/sessions/sess_1/replay?agentId=agent_1'),
      { params: Promise.resolve({ sessionId: 'sess_1' }) },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.replay.sessionId).toBe('sess_1');
    expect(body.replay.attachmentMetadata[0]).toMatchObject({ attachmentId: 'att_1' });
    expect(body.replay.events[0].payload).not.toHaveProperty('data');
  });

  it('redacts raw media fields from replay payloads', () => {
    const redacted = redactReplayPayload({
      attachmentId: 'att_1',
      data: 'base64-bytes',
      base64: 'abc',
      bytes: Buffer.from('x'),
      fileName: 'scan.png',
      mimeType: 'image/png',
      sizeBytes: 100,
    });

    expect(redacted).toEqual({
      attachmentId: 'att_1',
      fileName: 'scan.png',
      mimeType: 'image/png',
      sizeBytes: 100,
    });
  });

  it('returns 401 without admin or internal auth', async () => {
    vi.mocked(resolveAdminSession).mockResolvedValue(null);
    delete process.env.ASKABLE_INTERNAL_SERVICE_TOKEN;

    const response = await GET(
      new NextRequest('http://localhost/api/askable/admin/sessions/sess_1/replay'),
      { params: Promise.resolve({ sessionId: 'sess_1' }) },
    );

    expect(response.status).toBe(401);
  });
});
