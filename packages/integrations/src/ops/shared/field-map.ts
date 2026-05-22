/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module integrations/ops/shared/field-map
 *
 * Field map merge helpers for profile + vendor defaults (§2.3).
 */

/**
 * Merges vendor defaults with tenant profile overrides (profile wins).
 *
 * @param defaults - Op-provided canonical map per vendor field.
 * @param overrides - Tenant `IntegrationProfileOpConfig.fieldMap` JSON.
 *
 * Invariants:
 *
 * - Returns string-to-string map only; non-string overrides are skipped.
 */
export function mergeFieldMap(
  defaults: Record<string, string>,
  overrides: Record<string, unknown>,
): Record<string, string> {

  const merged = { ...defaults };
  for (const [key, value] of Object.entries(overrides)) {
    if (typeof value === `string` && value.trim().length > 0) {
      merged[key] = value;
    }
  }
  return merged;

}

/**
 * Inverts canonical → vendor map (first vendor key wins on collision).
 */
export function invertFieldMap(
  fieldMap: Record<string, string>,
): Record<string, string> {

  const inverted: Record<string, string> = {};
  for (const [canonical, vendor] of Object.entries(fieldMap)) {
    if (!(vendor in inverted)) {
      inverted[vendor] = canonical;
    }
  }
  return inverted;

}

/**
 * Maps canonical update fields to vendor property names; enforces allowlist.
 *
 * @param fields - Caller fields keyed by canonical names.
 * @param fieldMap - Effective canonical → vendor map.
 * @param writeAllowlist - Canonical keys permitted for PATCH.
 */
export function mapCanonicalFieldsToVendor(
  fields: Record<string, unknown>,
  fieldMap: Record<string, string>,
  writeAllowlist: string[],
): Record<string, unknown> {

  const allow = new Set(writeAllowlist);
  const properties: Record<string, unknown> = {};
  for (const [canonicalKey, value] of Object.entries(fields)) {
    if (!allow.has(canonicalKey)) {
      continue;
    }
    const vendorKey = fieldMap[canonicalKey] ?? canonicalKey;
    properties[vendorKey] = value;
  }
  return properties;

}

/**
 * Maps a flat vendor record to canonical keys using inverted field map.
 */
export function mapVendorRecordToCanonical(
  externalId: string | undefined,
  record: Record<string, unknown>,
  fieldMap: Record<string, string>,
): Record<string, unknown> {

  const inverted = invertFieldMap(fieldMap);
  const out: Record<string, unknown> = {};
  if (externalId) {
    out.externalId = externalId;
  }
  for (const [vendorKey, value] of Object.entries(record)) {
    const canonical = inverted[vendorKey] ?? vendorKey;
    out[canonical] = value;
  }
  return out;

}

/**
 * Maps a HubSpot v3 contact row to a flat canonical record.
 */
export function mapHubSpotContactToCanonical(
  contact: { id?: string; properties?: Record<string, unknown> },
  fieldMap: Record<string, string>,
): Record<string, unknown> {

  const props = contact.properties ?? {};
  const inverted = invertFieldMap(fieldMap);
  const out: Record<string, unknown> = {};
  if (contact.id) {
    out.externalId = contact.id;
  }
  for (const [vendorKey, value] of Object.entries(props)) {
    const canonical = inverted[vendorKey] ?? vendorKey;
    out[canonical] = value;
  }
  return out;

}
