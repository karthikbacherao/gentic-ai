import { randomUUID } from 'node:crypto';
import {
  knowledgeEdgeCreateSchema,
  knowledgeEdgeSchema,
  type KnowledgeEdge,
  type KnowledgeEdgeCreateInput,
} from './schema';

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Builds a validated KnowledgeEdge for persistence.
 */
export function mintKnowledgeEdge(
  tenantId: string,
  input: KnowledgeEdgeCreateInput,
): KnowledgeEdge {
  const parsed = knowledgeEdgeCreateSchema.parse(input);
  const ts = nowIso();
  const candidate: KnowledgeEdge = {
    id: parsed.id ?? randomUUID(),
    tenantId,
    fromNodeId: parsed.fromNodeId,
    toNodeId: parsed.toNodeId,
    relationType: parsed.relationType,
    weight: parsed.weight,
    createdAt: ts,
    updatedAt: ts,
    schemaVersion: parsed.schemaVersion ?? `kg-v1`,
    sourceDocumentId: parsed.sourceDocumentId ?? null,
  };
  return knowledgeEdgeSchema.parse(candidate);
}
