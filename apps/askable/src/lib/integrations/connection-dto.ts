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

export function toConnectionListItem(
  row: IntegrationConnection & { profile: IntegrationProfile | null },
): ConnectionListItem {

  return {
    id: row.id,
    vendor: row.vendor,
    displayName: row.displayName,
    status: row.status,
    keyFingerprintSuffix: row.keyFingerprintSuffix,
    updatedAt: row.updatedAt.toISOString(),
    hasProfile: !!row.profile,
    profileContentHash: row.profile?.profileContentHash ?? null,
  };

}
