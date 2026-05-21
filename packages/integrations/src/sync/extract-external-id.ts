/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module integrations/sync/extract-external-id
 */

/**
 * Extracts vendor external id from a raw CRM contact record.
 *
 * @param vendor - Connection vendor.
 * @param record - Adapter-normalized or raw vendor object.
 */
export function extractContactExternalId(
  vendor: string,
  record: unknown,
): string | null {

  if (!record || typeof record !== `object`) {
    return null;
  }
  const row = record as Record<string, unknown>;
  if (vendor === `hubspot` && typeof row.id === `string`) {
    return row.id;
  }
  if (typeof row.id === `string`) {
    return row.id;
  }
  if (typeof row.Id === `string`) {
    return row.Id;
  }
  return null;

}
