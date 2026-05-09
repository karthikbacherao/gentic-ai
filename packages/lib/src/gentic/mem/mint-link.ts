import { randomUUID } from 'node:crypto';
import { memLinkCreateSchema, memLinkSchema, type MemLink, type MemLinkCreateInput } from './schema';

function nowIso(): string {
  return new Date().toISOString();
}

export function mintMemLink(tenantId: string, input: MemLinkCreateInput): MemLink {
  const parsed = memLinkCreateSchema.parse(input);
  const id = parsed.id ?? randomUUID();
  const candidate: MemLink = {
    id,
    tenantId,
    fromNodeId: parsed.fromNodeId,
    toNodeId: parsed.toNodeId,
    relationType: parsed.relationType,
    weight: parsed.weight,
    createdByWorkflow: parsed.createdByWorkflow,
    meta: parsed.meta,
    createdAt: nowIso(),
  };
  return memLinkSchema.parse(candidate);
}
