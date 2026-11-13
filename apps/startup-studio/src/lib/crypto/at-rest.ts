import { aesGcmDecrypt, aesGcmEncrypt } from './aead';
import { getEncryptionPolicy, isDataEncryptionEnabled } from './config';
import { isEnvelope, packEnvelope, parseEnvelope } from './envelope';
import { getDecryptKey, getEncryptKey } from './keys';
import type { EncryptionPolicy, FieldContext } from './types';
import { PlaintextForbiddenError } from './types';

export { isEnvelope } from './envelope';
export { blindIndexEmail, hashSessionToken, normalizeEmail } from './blind-index';
export {
  getDataEncryptionConfig,
  getEncryptionPolicy,
  isDataEncryptionEnabled,
} from './config';
export { resetCryptoKeyCache, hasBlindIndexKey } from './keys';
export type { FieldContext, EncryptionPolicy, DataEncryptionConfig } from './types';
export {
  DecryptionFailedError,
  EncryptionConfigError,
  PlaintextForbiddenError,
  UnknownKeyVersionError,
} from './types';

const SCHEMA = 'gentic_startup_studio';

export function buildAad(ctx: FieldContext): Buffer {
  const binding = ctx.rowId ?? ctx.logicalKey ?? '';
  const aad = [SCHEMA, ctx.table, ctx.column, ctx.tenantId, ctx.userId, binding].join('|');
  return Buffer.from(aad, 'utf8');
}

export function encryptString(plaintext: string, ctx: FieldContext): string {
  if (!isDataEncryptionEnabled()) return plaintext;
  const { version, key } = getEncryptKey();
  const { iv, ciphertext, tag } = aesGcmEncrypt(
    key,
    Buffer.from(plaintext, 'utf8'),
    buildAad(ctx),
  );
  return packEnvelope({ version, iv, ciphertext, tag });
}

export function decryptString(stored: string, ctx: FieldContext): string {
  const parsed = parseEnvelope(stored);
  const key = getDecryptKey(parsed.version);
  const plain = aesGcmDecrypt(key, parsed, buildAad(ctx));
  return plain.toString('utf8');
}

export function encryptJson(value: unknown, ctx: FieldContext): string {
  return encryptString(JSON.stringify(value), ctx);
}

export function decryptJson(stored: string, ctx: FieldContext): unknown {
  return JSON.parse(decryptString(stored, ctx)) as unknown;
}

/** Binary envelope as UTF-8 string bytes (same wire format). */
export function encryptBytes(buf: Buffer, ctx: FieldContext): Buffer {
  return Buffer.from(encryptString(buf.toString('base64'), ctx), 'utf8');
}

export function decryptBytes(buf: Buffer, ctx: FieldContext): Buffer {
  const b64 = decryptString(buf.toString('utf8'), ctx);
  return Buffer.from(b64, 'base64');
}

function resolvePolicy(policy?: EncryptionPolicy): EncryptionPolicy {
  return policy ?? getEncryptionPolicy();
}

/**
 * Decode a stored string column: envelope → decrypt; legacy plaintext per policy.
 */
export function decodeStoredString(
  stored: string,
  ctx: FieldContext,
  policy?: EncryptionPolicy,
): string {
  if (!isDataEncryptionEnabled()) return stored;
  if (isEnvelope(stored)) return decryptString(stored, ctx);

  const resolved = resolvePolicy(policy);
  if (resolved === 'fail-closed') {
    throw new PlaintextForbiddenError(
      `Plaintext forbidden for ${ctx.table}.${ctx.column} (fail-closed)`,
    );
  }
  return stored;
}

/**
 * Decode a Json column that may be an envelope string, legacy object/array, or JSON string.
 */
export function decodeStoredJson(
  stored: unknown,
  ctx: FieldContext,
  policy?: EncryptionPolicy,
): unknown {
  if (!isDataEncryptionEnabled()) return stored;

  if (typeof stored === 'string' && isEnvelope(stored)) {
    return decryptJson(stored, ctx);
  }

  // Legacy plaintext JSON object/array/primitive
  if (stored !== null && typeof stored === 'object') {
    const resolved = resolvePolicy(policy);
    if (resolved === 'fail-closed') {
      throw new PlaintextForbiddenError(
        `Plaintext JSON forbidden for ${ctx.table}.${ctx.column} (fail-closed)`,
      );
    }
    return stored;
  }

  if (typeof stored === 'string') {
    // Non-envelope string: dual-read as plaintext JSON text or raw string
    const resolved = resolvePolicy(policy);
    if (resolved === 'fail-closed') {
      throw new PlaintextForbiddenError(
        `Plaintext forbidden for ${ctx.table}.${ctx.column} (fail-closed)`,
      );
    }
    try {
      return JSON.parse(stored) as unknown;
    } catch {
      return stored;
    }
  }

  return stored;
}

/** Encode value for a Json column when encryption is on (envelope string). */
export function encodeJsonForStorage(value: unknown, ctx: FieldContext): unknown {
  if (!isDataEncryptionEnabled()) return value;
  return encryptJson(value, ctx);
}

/** Encode string for a String column when encryption is on. */
export function encodeStringForStorage(value: string, ctx: FieldContext): string {
  if (!isDataEncryptionEnabled()) return value;
  return encryptString(value, ctx);
}

export function encodeNullableStringForStorage(
  value: string | null | undefined,
  ctx: FieldContext,
): string | null {
  if (value == null) return null;
  return encodeStringForStorage(value, ctx);
}

export function decodeNullableString(
  stored: string | null | undefined,
  ctx: FieldContext,
  policy?: EncryptionPolicy,
): string | null {
  if (stored == null) return null;
  return decodeStoredString(stored, ctx, policy);
}
