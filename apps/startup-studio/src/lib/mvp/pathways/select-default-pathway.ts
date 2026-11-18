import { DEFAULT_SCOPING_PATHWAY, type ScopingPathwayId } from './types';

/**
 * Default pathway is always S1 (YC Wedge + Cap).
 * Later: suggest S3 when Top 3 RATs dominate ingest.
 */
export function selectDefaultPathway(ingest?: {
  top3Rats?: Array<{ id: string }>;
}): ScopingPathwayId {
  void ingest;
  return DEFAULT_SCOPING_PATHWAY;
}

export function selectPathwayOrDefault(
  override: ScopingPathwayId | undefined | null,
  ingest?: { top3Rats?: Array<{ id: string }> },
): ScopingPathwayId {
  return override || selectDefaultPathway(ingest);
}
