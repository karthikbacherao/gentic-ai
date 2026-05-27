import {
  knowledgeNodeCreateSchema,
  knowledgeNodeSchema,
  type KnowledgeNode,
  type KnowledgeNodeCreateInput,
} from './schema';
import { defaultKgPolicy, defaultKgScores, defaultKgSource } from './policy';

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Builds a validated KnowledgeNode for persistence.
 */
export function mintKnowledgeNode(
  tenantId: string,
  input: KnowledgeNodeCreateInput,
): KnowledgeNode {
  const parsed = knowledgeNodeCreateSchema.parse(input);
  const ts = nowIso();
  const candidate: KnowledgeNode = {
    id: parsed.id!,
    tenantId,
    userId: parsed.userId,
    agentId: parsed.agentId ?? null,
    spaceName: parsed.spaceName,
    nodeType: parsed.nodeType,
    content: parsed.content ?? {},
    tags: parsed.tags ?? [],
    createdAt: ts,
    updatedAt: ts,
    eventTime: ts,
    source: defaultKgSource(parsed.source),
    scores: defaultKgScores(),
    policy: defaultKgPolicy(parsed.policy),
    schemaVersion: parsed.schemaVersion ?? `kg-v1`,
    knowledgeCollectionId: parsed.knowledgeCollectionId ?? null,
    regionId: parsed.regionId ?? null,
    sourceDocumentId: parsed.sourceDocumentId ?? null,
    sourceChunkId: parsed.sourceChunkId ?? null,
  };
  return knowledgeNodeSchema.parse(candidate);
}
