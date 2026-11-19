import { afterEach, describe, expect, it } from 'vitest';
import { assertEncryptionReady } from '@/lib/crypto/config';
import { resetCryptoKeyCache } from '@/lib/crypto/keys';
import { EncryptionConfigError } from '@/lib/crypto/types';
import { signIn } from '@/lib/auth/service';

const PREV = { ...process.env };

afterEach(() => {
  process.env = { ...PREV };
  resetCryptoKeyCache();
});

describe('auth encryption gate', () => {
  it('assertEncryptionReady throws when encryption is on without KEK', () => {
    process.env.LAUNCHOS_DATA_ENCRYPTION = 'on';
    delete process.env.LAUNCHOS_DATA_KEK;
    delete process.env.LAUNCHOS_DATA_BLIND_INDEX_KEY;
    expect(() => assertEncryptionReady()).toThrow(EncryptionConfigError);
    expect(() => assertEncryptionReady()).toThrow(/LAUNCHOS_DATA_KEK/);
  });

  it('signIn returns encryption_misconfigured instead of invalid_credentials', async () => {
    process.env.LAUNCHOS_DATA_ENCRYPTION = 'on';
    delete process.env.LAUNCHOS_DATA_KEK;
    delete process.env.LAUNCHOS_DATA_BLIND_INDEX_KEY;
    process.env.NEXT_PUBLIC_APP_TENANT_ID = 'gentic-startup-studio';

    const result = await signIn({
      tenantId: 'gentic-startup-studio',
      email: 'demo@gentic.in',
      password: 'demo-password',
    });
    expect(result).toMatchObject({
      code: 'encryption_misconfigured',
      error: expect.stringMatching(/LAUNCHOS_DATA_KEK/),
    });
  });
});
