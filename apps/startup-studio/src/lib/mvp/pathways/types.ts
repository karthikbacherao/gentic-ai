export const SCOPING_PATHWAY_IDS = ['S1', 'S2', 'S3', 'S4'] as const;
export type ScopingPathwayId = (typeof SCOPING_PATHWAY_IDS)[number];

export const DEFAULT_SCOPING_PATHWAY: ScopingPathwayId = 'S1';

export function isScopingPathwayId(value: unknown): value is ScopingPathwayId {
  return typeof value === 'string' && (SCOPING_PATHWAY_IDS as readonly string[]).includes(value);
}
