import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  blindIndexEmail,
  buildAad,
  decodeStoredJson,
  decryptJson,
  decryptString,
  encodeJsonForStorage,
  encryptJson,
  encryptString,
  hashSessionToken,
  isEnvelope,
  PlaintextForbiddenError,
  resetCryptoKeyCache,
} from '@/lib/crypto';

const TEST_KEK = Buffer.alloc(32, 1).toString('base64');
const TEST_KEK_V2 = Buffer.alloc(32, 3).toString('base64');
const TEST_BLIND = Buffer.alloc(32, 2).toString('base64');

const ctx = {
  table: 'founder_stage_artifact',
  column: 'payload',
  tenantId: 'tenant-a',
  userId: 'user-a',
  logicalKey: 'phase1:v1',
};

function enableEncryption(version = 1) {
  process.env.LAUNCHOS_DATA_ENCRYPTION = 'on';
  process.env.LAUNCHOS_DATA_ENCRYPTION_POLICY = 'dual-read';
  process.env.LAUNCHOS_DATA_KEK = version === 2 ? TEST_KEK_V2 : TEST_KEK;
  process.env.LAUNCHOS_DATA_KEK_VERSION = String(version);
  process.env.LAUNCHOS_DATA_BLIND_INDEX_KEY = TEST_BLIND;
  if (version === 2) {
    process.env.LAUNCHOS_DATA_KEK_PRIOR = JSON.stringify({ '1': TEST_KEK });
  } else {
    delete process.env.LAUNCHOS_DATA_KEK_PRIOR;
  }
  resetCryptoKeyCache();
}

function disableEncryption() {
  process.env.LAUNCHOS_DATA_ENCRYPTION = 'off';
  delete process.env.LAUNCHOS_DATA_KEK;
  delete process.env.LAUNCHOS_DATA_KEK_PRIOR;
  delete process.env.LAUNCHOS_DATA_BLIND_INDEX_KEY;
  resetCryptoKeyCache();
}

describe('at-rest encryption', () => {
  beforeEach(() => {
    enableEncryption();
  });

  afterEach(() => {
    disableEncryption();
  });

  it('round-trips string and json envelopes', () => {
    const enc = encryptString('hello founder', ctx);
    expect(isEnvelope(enc)).toBe(true);
    expect(enc.startsWith('enc:v1.')).toBe(true);
    expect(decryptString(enc, ctx)).toBe('hello founder');

    const payload = { score: 42, nested: { ok: true } };
    const jsonEnc = encryptJson(payload, ctx);
    expect(decryptJson(jsonEnc, ctx)).toEqual(payload);
  });

  it('rejects tampered ciphertext and wrong AAD', () => {
    const enc = encryptString('secret', ctx);
    const tampered = `${enc.slice(0, -4)}AAAA`;
    expect(() => decryptString(tampered, ctx)).toThrow();

    const wrongCtx = { ...ctx, tenantId: 'other-tenant' };
    expect(() => decryptString(enc, wrongCtx)).toThrow();
  });

  it('dual-reads legacy plaintext JSON and fail-closes when configured', () => {
    const legacy = { draft: true };
    expect(decodeStoredJson(legacy, ctx, 'dual-read')).toEqual(legacy);
    expect(() => decodeStoredJson(legacy, ctx, 'fail-closed')).toThrow(PlaintextForbiddenError);

    const enc = encryptJson(legacy, ctx);
    expect(decodeStoredJson(enc, ctx, 'fail-closed')).toEqual(legacy);
  });

  it('encodeJsonForStorage is passthrough when encryption is off', () => {
    disableEncryption();
    const value = { a: 1 };
    expect(encodeJsonForStorage(value, ctx)).toEqual(value);
  });

  it('blind-indexes emails case-insensitively and hashes session tokens', () => {
    expect(blindIndexEmail('Demo@Gentic.in')).toBe(blindIndexEmail('demo@gentic.in'));
    expect(blindIndexEmail('a@b.com')).not.toBe(blindIndexEmail('c@d.com'));
    expect(hashSessionToken('tok_abc')).toHaveLength(64);
    expect(hashSessionToken('tok_abc')).not.toBe(hashSessionToken('tok_xyz'));
  });

  it('decrypts prior key versions after rotation', () => {
    const encV1 = encryptString('legacy-row', ctx);
    enableEncryption(2);
    expect(decryptString(encV1, ctx)).toBe('legacy-row');
    const encV2 = encryptString('new-row', ctx);
    expect(encV2.startsWith('enc:v2.')).toBe(true);
    expect(decryptString(encV2, ctx)).toBe('new-row');
  });

  it('builds stable AAD', () => {
    const aad = buildAad(ctx).toString('utf8');
    expect(aad).toBe(
      'gentic_startup_studio|founder_stage_artifact|payload|tenant-a|user-a|phase1:v1',
    );
  });
});
