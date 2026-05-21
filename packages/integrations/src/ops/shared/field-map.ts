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
