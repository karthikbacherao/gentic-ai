import { createHash } from 'node:crypto';

/**
 * Deterministic node/edge ids for idempotent graph projection (I9 / G2).
 */
export function stableKnowledgeId(
  tenantId: string,
  kind: string,
  ref: string,
): string {
  const hex = createHash(`sha256`)
    .update(`${tenantId}\0${kind}\0${ref}`)
    .digest(`hex`)
    .slice(0, 32);
  const variant = ((Number.parseInt(hex.slice(12, 14), 16) & 0x3f) | 0x80)
    .toString(16)
    .padStart(2, `0`);
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `4${hex.slice(12, 15)}`,
    `${variant}${hex.slice(15, 17)}`,
    hex.slice(17, 29),
  ].join(`-`);
}
