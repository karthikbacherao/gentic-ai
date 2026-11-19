import { describe, expect, it } from 'vitest';
import { readJsonResponse } from '@/lib/http/read-json-response';

describe('readJsonResponse', () => {
  it('parses JSON bodies', async () => {
    const res = new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
    await expect(readJsonResponse<{ ok: boolean }>(res)).resolves.toEqual({ ok: true });
  });

  it('throws a clear error for HTML error pages', async () => {
    const res = new Response('<!DOCTYPE html><html><body>Gateway Timeout</body></html>', {
      status: 504,
      headers: { 'Content-Type': 'text/html' },
    });
    await expect(readJsonResponse(res)).rejects.toThrow(/HTML \(504\)/);
  });

  it('throws the operator message for HTML 404 (missing deployed route)', async () => {
    const res = new Response('<!DOCTYPE html><html><body>Not Found</body></html>', {
      status: 404,
      headers: { 'Content-Type': 'text/html' },
    });
    await expect(readJsonResponse(res)).rejects.toThrow(
      /API returned HTML \(404\) instead of JSON — check the route deploy/,
    );
  });
});
