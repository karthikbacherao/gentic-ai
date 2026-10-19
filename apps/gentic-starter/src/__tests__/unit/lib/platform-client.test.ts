import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { platformDbOperation } from '@/lib/platform/client';

describe('platformDbOperation', () => {
  const env = process.env;
  const fetchMock = vi.fn();

  beforeEach(() => {
    process.env = {
      ...env,
      GENTIC_PLATFORM_BASE_URL: 'https://askable.test',
      GENTIC_PLATFORM_ACCESS_TOKEN: 'gpt_test_token',
      NEXT_PUBLIC_APP_TENANT_ID: 'gentic-starter',
      STARTER_PG_SCHEMA: 'gentic_starter',
    };
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    process.env = env;
    vi.unstubAllGlobals();
  });

  it('posts db ops with bearer, scope headers, and securityContext', async () => {
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          success: true,
          tenantId: 'gentic-starter',
          schemaName: 'gentic_starter',
          data: { id: 'item-1', title: 'Hello' },
        }),
        { status: 200 },
      ),
    );

    const data = await platformDbOperation<{ id: string; title: string }>(
      {
        operation: 'create',
        table: 'starter-items',
        data: { id: 'item-1', title: 'Hello', status: 'open' },
      },
      { tenantId: 'gentic-starter', userId: 'user-1' },
    );

    expect(data).toEqual({ id: 'item-1', title: 'Hello' });
    expect(fetchMock).toHaveBeenCalledOnce();

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://askable.test/api/platform/db/ops');
    expect(init.method).toBe('POST');

    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer gpt_test_token');
    expect(headers.get('X-Tenant-Id')).toBe('gentic-starter');
    expect(headers.get('X-PG-Schema')).toBe('gentic_starter');

    const body = JSON.parse(String(init.body));
    expect(body.securityContext).toEqual({ tenantId: 'gentic-starter', userId: 'user-1' });
    expect(body.table).toBe('starter-items');
  });

  it('throws PlatformClientError on platform failure', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ success: false, error: 'db_error', code: 'db_error' }), {
        status: 400,
      }),
    );

    await expect(
      platformDbOperation(
        { operation: 'list', table: 'starter-items' },
        { tenantId: 'gentic-starter', userId: 'user-1' },
      ),
    ).rejects.toThrow('db_error');
  });
});
