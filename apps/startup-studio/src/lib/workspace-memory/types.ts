export type FactStatus = 'draft' | 'committed';

export type WorkspaceFact = {
  factKey: string;
  namespace: string;
  value: unknown;
  status: FactStatus;
  sourceArtifactKey?: string | null;
  sourceVersion?: number | null;
};

export type ContextPack = {
  tenantId: string;
  userId: string;
  stageId?: string;
  facts: WorkspaceFact[];
};
