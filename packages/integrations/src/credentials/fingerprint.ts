/**
 * Derives a non-reversible UI suffix for write-only key display (Design Spec §4).
 */
export function deriveKeyFingerprintSuffix(plaintext: string): string {
  const trimmed = plaintext.trim();
  if (trimmed.length === 0) {
    return '';
  }
  if (trimmed.length <= 4) {
    return '****';
  }
  return `****${trimmed.slice(-4)}`;
}
