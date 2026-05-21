/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/payload-fingerprint
 */

import { createHash } from 'node:crypto';

/**
 * Canonical SHA-256 fingerprint for changelog dedupe forensics (§3.5).
 *
 * @param payload - Vendor-normalized record snapshot.
 */
export function computePayloadFingerprint(payload: unknown): string {

  const canonical = JSON.stringify(sortJson(payload));
  return createHash(`sha256`).update(canonical).digest(`hex`);

}

function sortJson(value: unknown): unknown {

  if (value === null || typeof value !== `object`) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(sortJson);
  }
  const record = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(record).sort()) {
    sorted[key] = sortJson(record[key]);
  }
  return sorted;

}
