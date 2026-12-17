import { describe, expect, it, vi } from 'vitest';
import { createGeminiEphemeralToken } from './ephemeral-token';
import { createGeminiLiveTokenHandler, isAllowedTokenRequestOrigin } from './live-token-route';
import { buildLiveGenAIOptions, fetchGeminiLiveToken } from './live-token-client';

const SECRET = 'AIza-test-secret-key-0000000000000000000';

function okFetch(body: unknown): typeof fetch {
  return vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => JSON.stringify(body),
  }) as unknown as typeof fetch;
}

describe('createGeminiEphemeralToken (T12)', () => {
  it('fails with reason=config when the API key or project is missing, without calling Google', async () => {
    const fetchImpl = vi.fn() as unknown as typeof fetch;

    const noKey = await createGeminiEphemeralToken({ apiKey: '', projectId: 'p', fetchImpl });
    const noProject = await createGeminiEphemeralToken({ apiKey: SECRET, projectId: '', fetchImpl });

    expect(noKey).toMatchObject({ ok: false, reason: 'config' });
    expect(noProject).toMatchObject({ ok: false, reason: 'config' });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('mints a single-use token and locks model + system prompt when constraints are given', async () => {
    const fetchImpl = okFetch({ token: 'auth_tokens/abc', expiresIn: 450 });

    const result = await createGeminiEphemeralToken({
      apiKey: SECRET,
      projectId: 'proj-1',
      googleCredentials: '',
      constraints: { model: 'models/gemini-2.0-flash-exp', systemInstruction: 'SYS' },
      fetchImpl,
    });

    expect(result).toEqual({ ok: true, token: 'auth_tokens/abc', expiresIn: 450 });
    const [url, init] = (fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(String(url)).toContain('/projects/proj-1/locations/global/authTokens:create');
    const body = JSON.parse(init.body);
    expect(body.config.uses).toBe(1);
    expect(body.config.liveConnectConstraints.model).toBe('models/gemini-2.0-flash-exp');
    expect(body.config.liveConnectConstraints.system_instruction.parts[0].text).toBe('SYS');
  });

  it('sets expiry timestamps when TTLs are requested and omits constraints otherwise', async () => {
    const fetchImpl = okFetch({ token: 'auth_tokens/x' });

    await createGeminiEphemeralToken({
      apiKey: SECRET,
      projectId: 'p',
      expireInSeconds: 600,
      newSessionExpireInSeconds: 60,
      fetchImpl,
    });

    const body = JSON.parse((fetchImpl as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1].body);
    expect(body.config.liveConnectConstraints).toBeUndefined();
    expect(Date.parse(body.config.expireTime)).toBeGreaterThan(Date.now());
    expect(Date.parse(body.config.newSessionExpireTime)).toBeLessThan(Date.parse(body.config.expireTime));
  });

  it('returns reason=upstream (never the API key) when Google rejects the request', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      text: async () => 'forbidden',
    }) as unknown as typeof fetch;

    const result = await createGeminiEphemeralToken({ apiKey: SECRET, projectId: 'p', fetchImpl });

    expect(result).toMatchObject({ ok: false, reason: 'upstream', status: 403 });
    expect(JSON.stringify(result)).not.toContain(SECRET);
  });

  it('returns reason=upstream when the response has no token', async () => {
    const result = await createGeminiEphemeralToken({
      apiKey: SECRET,
      projectId: 'p',
      fetchImpl: okFetch({}),
    });
    expect(result).toMatchObject({ ok: false, reason: 'upstream' });
  });
});

describe('isAllowedTokenRequestOrigin', () => {
  const req = (headers: Record<string, string>) =>
    new Request('https://app.example.com/api/gemini/live-token', { method: 'POST', headers });

  it('allows same-origin requests', () => {
    expect(isAllowedTokenRequestOrigin(req({ origin: 'https://app.example.com', host: 'app.example.com' }))).toBe(true);
  });

  it('rejects cross-origin requests unless allow-listed', () => {
    const cross = req({ origin: 'https://evil.example', host: 'app.example.com' });
    expect(isAllowedTokenRequestOrigin(cross)).toBe(false);
    expect(isAllowedTokenRequestOrigin(cross, ['https://evil.example'])).toBe(true);
  });

  it('requires same-origin fetch metadata when Origin is absent', () => {
    expect(isAllowedTokenRequestOrigin(req({ host: 'app.example.com' }))).toBe(false);
    expect(isAllowedTokenRequestOrigin(req({ 'sec-fetch-site': 'same-origin' }))).toBe(true);
  });
});

describe('createGeminiLiveTokenHandler', () => {
  const post = (headers: Record<string, string> = {}) =>
    new Request('https://app.example.com/api/gemini/live-token', {
      method: 'POST',
      headers: { origin: 'https://app.example.com', host: 'app.example.com', ...headers },
    });

  it('returns a no-store token for same-origin callers', async () => {
    const mint = vi.fn().mockResolvedValue({ ok: true, token: 'auth_tokens/t', expiresIn: 300 });
    const handler = createGeminiLiveTokenHandler({ mint, allowedOrigins: [] });

    const res = await handler(post());

    expect(res.status).toBe(200);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(await res.json()).toEqual({ token: 'auth_tokens/t', expiresIn: 300 });
    expect(mint).toHaveBeenCalledWith(expect.objectContaining({ expireInSeconds: 600 }));
  });

  it('rejects disallowed origins with 403 without minting', async () => {
    const mint = vi.fn();
    const handler = createGeminiLiveTokenHandler({ mint, allowedOrigins: [] });

    const res = await handler(post({ origin: 'https://evil.example' }));

    expect(res.status).toBe(403);
    expect(mint).not.toHaveBeenCalled();
  });

  it('fails closed with 503 (no key, no upstream detail) when minting fails', async () => {
    const mint = vi.fn().mockResolvedValue({ ok: false, reason: 'upstream', message: `bad ${SECRET}` });
    const handler = createGeminiLiveTokenHandler({ mint, allowedOrigins: [] });
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const res = await handler(post());
    const raw = await res.text();

    expect(res.status).toBe(503);
    expect(raw).not.toContain(SECRET);
    expect(JSON.parse(raw).token).toBeUndefined();
    errorSpy.mockRestore();
  });

  it('rate limits per IP', async () => {
    const mint = vi.fn().mockResolvedValue({ ok: true, token: 't', expiresIn: 1 });
    const handler = createGeminiLiveTokenHandler({ mint, allowedOrigins: [], maxRequestsPerWindow: 2 });

    const statuses = [];
    for (let i = 0; i < 3; i += 1) {
      statuses.push((await handler(post({ 'x-forwarded-for': '1.2.3.4' }))).status);
    }

    expect(statuses).toEqual([200, 200, 429]);
  });
});

describe('live-token-client', () => {
  it('fetchGeminiLiveToken returns the token and POSTs to the default endpoint', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ token: 'auth_tokens/c' }),
    }) as unknown as typeof fetch;

    await expect(fetchGeminiLiveToken(undefined, fetchImpl)).resolves.toBe('auth_tokens/c');
    expect(fetchImpl).toHaveBeenCalledWith('/api/gemini/live-token', expect.objectContaining({ method: 'POST' }));
  });

  it('fetchGeminiLiveToken throws on HTTP errors', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 503 }) as unknown as typeof fetch;
    await expect(fetchGeminiLiveToken('/x', fetchImpl)).rejects.toThrow(/HTTP 503/);
  });

  it('buildLiveGenAIOptions selects v1alpha only for ephemeral tokens', () => {
    expect(buildLiveGenAIOptions('auth_tokens/abc')).toEqual({
      apiKey: 'auth_tokens/abc',
      httpOptions: { apiVersion: 'v1alpha' },
    });
    expect(buildLiveGenAIOptions('plain-key')).toEqual({ apiKey: 'plain-key' });
  });
});
