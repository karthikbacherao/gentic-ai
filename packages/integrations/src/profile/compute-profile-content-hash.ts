/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/profile/compute-profile-content-hash
 *
 * Deterministic profile hash (Design Spec §3.3).
 */

import { createHash } from 'node:crypto';

import type { ProfileOpConfigInput, ProfileSaveInput } from './types.js';

type HashOpConfig = {
  opId: string;
  fieldMap: Record<string, unknown>;
  filters: Record<string, unknown> | null;
  writeAllowlist: string[] | null;
};

function sortKeysRecord(
  value: Record<string, unknown>,
): Record<string, unknown> {

  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    sorted[key] = value[key];
  }
  return sorted;

}

function normalizeOpConfig(op: ProfileOpConfigInput): HashOpConfig {

  const fieldMap =
    op.fieldMap && typeof op.fieldMap === `object` ? op.fieldMap : {};
  const filters =
    op.filters && typeof op.filters === `object` ? op.filters : null;
  const writeAllowlist = Array.isArray(op.writeAllowlist)
    ? [...op.writeAllowlist].sort()
    : null;
  return {
    opId: op.opId,
    fieldMap: sortKeysRecord(fieldMap),
    filters: filters ? sortKeysRecord(filters) : null,
    writeAllowlist,
  };

}

/**
 * Computes `profileContentHash` from header fields + normalized op configs.
 *
 * @param input - Profile save payload (pre-validation).
 * @returns `sha256:<hex>` string stored on `IntegrationProfile`.
 *
 * Invariants:
 *
 * - Op configs sorted by `opId` before hashing.
 * - Missing optional header fields use stable defaults.
 */
export function computeProfileContentHash(
  input: Pick<
    ProfileSaveInput,
    `connectorVersion` | `cron` | `timeZone` | `dedupeKeyTemplate` | `opConfigs`
  >,
): string {

  const canonical = {
    connectorVersion: input.connectorVersion,
    cron: input.cron ?? null,
    timeZone: input.timeZone ?? `UTC`,
    dedupeKeyTemplate: input.dedupeKeyTemplate ?? null,
    opConfigs: [...input.opConfigs]
      .map(normalizeOpConfig)
      .sort((a, b) => a.opId.localeCompare(b.opId)),
  };
  const digest = createHash(`sha256`)
    .update(JSON.stringify(canonical))
    .digest(`hex`);
  return `sha256:${digest}`;

}
