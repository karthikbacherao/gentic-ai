/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * @module integrations/adapters/profile-filters
 */

import type { AdapterBinding } from '../runner/contracts.js';

/**
 * Reads per-op profile `filters` JSON from the L5 binding (H18/H24/H27).
 */
export function readProfileFilters(
  binding: AdapterBinding,
): Record<string, unknown> {

  const raw = binding.effectiveFilters;
  if (!raw || typeof raw !== `object` || Array.isArray(raw)) {
    return {};
  }
  return raw as Record<string, unknown>;

}

/**
 * @param filters - Profile filters object.
 * @param key - Filter key.
 */
export function requireFilterString(
  filters: Record<string, unknown>,
  key: string,
): string {

  const value = filters[key];
  if (typeof value !== `string` || !value.trim()) {
    throw new Error(
      `Profile filters.${key} is required for this operation`,
    );
  }
  return value.trim();

}

/**
 * @param filters - Profile filters object.
 * @param key - Filter key.
 */
export function optionalFilterString(
  filters: Record<string, unknown>,
  key: string,
): string | undefined {

  const value = filters[key];
  if (typeof value !== `string` || !value.trim()) {
    return undefined;
  }
  return value.trim();

}

/**
 * @param filters - Profile filters object.
 * @param key - Filter key.
 */
export function requireFilterNumber(
  filters: Record<string, unknown>,
  key: string,
): number {

  const value = filters[key];
  if (typeof value === `number` && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === `string` && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  throw new Error(
    `Profile filters.${key} must be a number for this operation`,
  );

}
