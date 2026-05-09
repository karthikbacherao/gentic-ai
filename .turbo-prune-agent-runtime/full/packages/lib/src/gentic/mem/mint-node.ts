import { randomUUID } from 'node:crypto';
import {
  defaultPolicy,
  defaultScores,
  defaultSource,
  memNodeCreateSchema,
  memNodeSchema,
  type MemNode,
  type MemNodeCreateInput,
} from './schema';

function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Builds a validated MemNode for persistence from a create payload + server-side tenant binding.
 */
export function mintMemNode(tenantId: string, input: MemNodeCreateInput): MemNode {
  const parsed = memNodeCreateSchema.parse(input);
  const id = parsed.id ?? randomUUID();
  const ts = nowIso();
  const candidate: MemNode = {
    id,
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
    source: defaultSource(parsed.source),
    scores: defaultScores,
    policy: { ...defaultPolicy, ...parsed.policy },
    schemaVersion: parsed.schemaVersion ?? 'v1',
  };
  return memNodeSchema.parse(candidate);
}
