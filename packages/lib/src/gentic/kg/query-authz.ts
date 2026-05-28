import { z } from 'zod';

export const authzDenialSchema = z.object({
  code: z.string().min(1),
  message: z.string().min(1),
  resourceType: z.enum([
    `knowledge_collection`,
    `knowledge_region`,
    `document_class`,
    `tenant`,
  ]),
  resourceId: z.string().optional().nullable(),
});

export type AuthzDenial = z.infer<typeof authzDenialSchema>;

export const knowledgeQueryAuthzScopeSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  role: z.string().min(1),
  knowledgeCollectionIds: z.union([
    z.literal(`all`),
    z.array(z.string().min(1)),
  ]),
  allowedDocumentClasses: z.union([
    z.literal(`all`),
    z.array(z.string().min(1)),
  ]),
});

export type KnowledgeQueryAuthzScope = z.infer<
  typeof knowledgeQueryAuthzScopeSchema
>;

export type AuthorizeKnowledgeQueryInput = {
  tenantId: string;
  userId: string;
  knowledgeCollectionId?: string | null;
  requestedDocumentClasses?: string[] | null;
  resolvedScope?: KnowledgeQueryAuthzScope;
};

export type AuthorizeKnowledgeQueryResult = {
  allowed: boolean;
  scope: KnowledgeQueryAuthzScope;
  denials: AuthzDenial[];
};

/**
 * Validates requested collection / document-class against resolved scope (G6).
 */
export function authorizeKnowledgeQuery(
  input: AuthorizeKnowledgeQueryInput,
): AuthorizeKnowledgeQueryResult {
  const scope = input.resolvedScope ?? defaultDenyScope(input);
  const denials: AuthzDenial[] = [];

  if (input.knowledgeCollectionId) {
    if (
      scope.knowledgeCollectionIds !== `all` &&
      !scope.knowledgeCollectionIds.includes(input.knowledgeCollectionId)
    ) {
      denials.push({
        code: `collection_denied`,
        message: `User cannot query knowledge collection ${input.knowledgeCollectionId}`,
        resourceType: `knowledge_collection`,
        resourceId: input.knowledgeCollectionId,
      });
    }
  } else if (
    scope.knowledgeCollectionIds !== `all` &&
    scope.knowledgeCollectionIds.length === 0
  ) {
    denials.push({
      code: `no_accessible_collections`,
      message: `User has no accessible knowledge collections`,
      resourceType: `tenant`,
      resourceId: input.tenantId,
    });
  }

  if (input.requestedDocumentClasses?.length) {
    for (const docClass of input.requestedDocumentClasses) {
      if (
        scope.allowedDocumentClasses !== `all` &&
        !scope.allowedDocumentClasses.includes(docClass)
      ) {
        denials.push({
          code: `document_class_denied`,
          message: `Document class ${docClass} is not allowed for this caller`,
          resourceType: `document_class`,
          resourceId: docClass,
        });
      }
    }
  }

  return {
    allowed: denials.length === 0,
    scope,
    denials,
  };
}

function defaultDenyScope(
  input: Pick<AuthorizeKnowledgeQueryInput, 'tenantId' | 'userId'>,
): KnowledgeQueryAuthzScope {
  return {
    tenantId: input.tenantId,
    userId: input.userId,
    role: `unknown`,
    knowledgeCollectionIds: [],
    allowedDocumentClasses: [],
  };
}

export type ChunkAuthzRow = {
  sourceChunkId: string;
  sourceDocumentId: string;
  knowledgeCollectionId: string | null;
  documentClass: string;
};

/**
 * Post-filters retrieval rows by authz scope; returns denials for audit.
 */
export function filterChunksByAuthzScope<T extends ChunkAuthzRow>(
  rows: T[],
  scope: KnowledgeQueryAuthzScope,
): { rows: T[]; filteredCount: number; denials: AuthzDenial[] } {
  const denials: AuthzDenial[] = [];
  const kept: T[] = [];

  for (const row of rows) {
    if (
      scope.knowledgeCollectionIds !== `all` &&
      row.knowledgeCollectionId &&
      !scope.knowledgeCollectionIds.includes(row.knowledgeCollectionId)
    ) {
      denials.push({
        code: `result_collection_denied`,
        message: `Filtered chunk from collection ${row.knowledgeCollectionId}`,
        resourceType: `knowledge_collection`,
        resourceId: row.knowledgeCollectionId,
      });
      continue;
    }
    if (
      scope.allowedDocumentClasses !== `all` &&
      !scope.allowedDocumentClasses.includes(row.documentClass)
    ) {
      denials.push({
        code: `result_document_class_denied`,
        message: `Filtered chunk with document class ${row.documentClass}`,
        resourceType: `document_class`,
        resourceId: row.documentClass,
      });
      continue;
    }
    kept.push(row);
  }

  return {
    rows: kept,
    filteredCount: rows.length - kept.length,
    denials,
  };
}

/**
 * Builds Prisma-style filter for corpus reads from authz scope.
 */
export function buildSourceDocumentAuthzFilter(scope: KnowledgeQueryAuthzScope): {
  knowledgeCollectionId?: { in: string[] };
  documentClass?: { in: string[] };
} {
  const filter: {
    knowledgeCollectionId?: { in: string[] };
    documentClass?: { in: string[] };
  } = {};

  if (scope.knowledgeCollectionIds !== `all`) {
    filter.knowledgeCollectionId = { in: scope.knowledgeCollectionIds };
  }
  if (scope.allowedDocumentClasses !== `all`) {
    filter.documentClass = { in: scope.allowedDocumentClasses };
  }

  return filter;
}
