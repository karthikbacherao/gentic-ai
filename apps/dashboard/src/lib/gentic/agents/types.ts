export type GenticAgentRecord = {
  id: string;
  name: string;
  type: string;
  status: string;
  configuration: Record<string, unknown> | null;
  knowledgeSourceIds: string[];
  createdAt: string;
  updatedAt: string;
};

export type GenticSkillCatalogEntry = {
  skillId: string;
  name: string;
  description: string | null;
  hasTool: boolean;
};

export type GenticKnowledgeCollectionRow = {
  id: string;
  key: string;
  name: string;
  isDefault: boolean;
};

export type GenticSourceBindingRow = {
  id: string;
  canonicalUrl: string;
  sourceType: string;
  knowledgeCollectionId: string;
  lastSyncedAt: string | null;
};

export type PatchGenticAgentInput = {
  name?: string;
  status?: 'draft' | 'active' | 'inactive';
  configuration?: Record<string, unknown>;
  knowledgeSourceIds?: string[];
};
