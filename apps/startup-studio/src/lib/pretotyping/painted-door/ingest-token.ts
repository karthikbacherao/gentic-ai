import { createHash, randomBytes } from 'crypto';

export function mintIngestToken(): { tokenId: string; token: string; tokenHash: string } {
  const tokenId = `itk_${randomBytes(8).toString('hex')}`;
  const token = `it_${randomBytes(24).toString('hex')}`;
  return { tokenId, token, tokenHash: hashIngestToken(token) };
}

export function hashIngestToken(token: string): string {
  return createHash('sha256').update(token.trim()).digest('hex');
}

export function verifyIngestToken(token: string, expectedHash: string | undefined): boolean {
  if (!expectedHash) return false;
  const actual = hashIngestToken(token);
  if (actual.length !== expectedHash.length) return false;
  let mismatch = 0;
  for (let i = 0; i < actual.length; i += 1) {
    mismatch |= actual.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  return mismatch === 0;
}
