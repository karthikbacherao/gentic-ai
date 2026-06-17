import type { IntegrationConnection, IntegrationSyncState } from '@repo/database/client';

export type IntegrationSyncStateRow = {
  id: string;
  connectionId: string;
  connectionVendor: string;
  connectionDisplayName: string | null;
  opId: string;
  cursor: string | null;
  updatedSince: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  updatedAt: string;
};

function toIsoString(value: Date | string | null | undefined): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toISOString();
}

export function toIntegrationSyncStateRow(
  row: IntegrationSyncState & {
    connection: Pick<IntegrationConnection, 'vendor' | 'displayName'>;
  },
): IntegrationSyncStateRow {
  return {
    id: row.id,
    connectionId: row.connectionId,
    connectionVendor: row.connection.vendor,
    connectionDisplayName: row.connection.displayName,
    opId: row.opId,
    cursor: row.cursor,
    updatedSince: toIsoString(row.updatedSince),
    lastSuccessAt: toIsoString(row.lastSuccessAt),
    lastError: row.lastError,
    updatedAt: toIsoString(row.updatedAt as Date | string) ?? new Date().toISOString(),
  };
}
