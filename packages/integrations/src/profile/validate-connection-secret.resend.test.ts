import { afterEach, describe, expect, it, vi } from 'vitest';

import { validateConnectionSecret } from './validate-connection-secret.js';

describe(`validateConnectionSecret (resend)`, () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it(`accepts full-access keys when domains list succeeds`, async () => {
    vi.stubGlobal(
      `fetch`,
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ data: [] }),
      }),
    );

    await expect(
      validateConnectionSecret(`resend`, `re_full_access_test_key_12345`),
    ).resolves.toBeUndefined();
  });

  it(`accepts sending-only keys (restricted_api_key on GET /domains)`, async () => {
    vi.stubGlobal(
      `fetch`,
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        text: async () =>
          JSON.stringify({
            name: `restricted_api_key`,
            message: `This API key is restricted to only send emails.`,
          }),
      }),
    );

    await expect(
      validateConnectionSecret(`resend`, `re_sending_only_test_key_12345`),
    ).resolves.toBeUndefined();
  });

  it(`rejects invalid keys`, async () => {
    vi.stubGlobal(
      `fetch`,
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        text: async () =>
          JSON.stringify({
            name: `invalid_api_key`,
            message: `API key is invalid.`,
          }),
      }),
    );

    await expect(
      validateConnectionSecret(`resend`, `re_invalid_test_key_12345678`),
    ).rejects.toThrow(/invalid/i);
  });

  it(`rejects keys without re_ prefix`, async () => {
    await expect(
      validateConnectionSecret(`resend`, `not-a-resend-key`),
    ).rejects.toThrow(/re_/);
  });
});
