import { upsertFact } from './facts';
import type { FactStatus } from './types';

/**
 * Project a flat record of known fact keys from an artifact payload.
 * Unknown nested fields stay on the artifact only (cold path).
 */
export async function projectFactsFromRecord(input: {
  tenantId: string;
  userId: string;
  records: Array<{ factKey: string; namespace: string; value: unknown }>;
  status: FactStatus;
  sourceArtifactKey?: string;
  sourceVersion?: number;
}): Promise<void> {
  for (const record of input.records) {
    await upsertFact({
      tenantId: input.tenantId,
      userId: input.userId,
      factKey: record.factKey,
      namespace: record.namespace,
      value: record.value,
      status: input.status,
      sourceArtifactKey: input.sourceArtifactKey,
      sourceVersion: input.sourceVersion,
    });
  }
}
