import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { DecryptionFailedError } from './types';

const IV_BYTES = 12;
const TAG_BYTES = 16;
const ALGO = 'aes-256-gcm';

export function aesGcmEncrypt(
  key: Buffer,
  plaintext: Buffer,
  aad: Buffer,
): { iv: Buffer; ciphertext: Buffer; tag: Buffer } {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALGO, key, iv);
  cipher.setAAD(aad);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  if (tag.length !== TAG_BYTES) {
    throw new Error(`Unexpected GCM tag length ${tag.length}`);
  }
  return { iv, ciphertext, tag };
}

export function aesGcmDecrypt(
  key: Buffer,
  input: { iv: Buffer; ciphertext: Buffer; tag: Buffer },
  aad: Buffer,
): Buffer {
  try {
    const decipher = createDecipheriv(ALGO, key, input.iv);
    decipher.setAAD(aad);
    decipher.setAuthTag(input.tag);
    return Buffer.concat([decipher.update(input.ciphertext), decipher.final()]);
  } catch {
    throw new DecryptionFailedError('AES-GCM authentication failed (bad key, AAD, or ciphertext)');
  }
}
