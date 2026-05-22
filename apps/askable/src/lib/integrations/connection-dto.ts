import type { IntegrationConnection, IntegrationProfile } from '@repo/database/client';

export type ConnectionListItem = {
  id: string;
  vendor: string;
  displayName: string | null;
  status: string;
  keyFingerprintSuffix: string | null;
  updatedAt: string;
  hasProfile: boolean;
  profileContentHash: string | null;
};

/** Prisma may return ISO strings when rows pass through the Redis cache extension. */
function toIsoString(value: Date | string): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

export function toConnectionListItem(
  row: IntegrationConnection & { profile: IntegrationProfile | null },
): ConnectionListItem {

  return {
    id: row.id,
    vendor: row.vendor,
    displayName: row.displayName,
    status: row.status,
    keyFingerprintSuffix: row.keyFingerprintSuffix,
    updatedAt: toIsoString(row.updatedAt as Date | string),
    hasProfile: !!row.profile,
    profileContentHash: row.profile?.profileContentHash ?? null,
  };

}
