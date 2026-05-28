import { describe, expect, it } from 'vitest';
import {
  authorizeKnowledgeQuery,
  buildSourceDocumentAuthzFilter,
  filterChunksByAuthzScope,
  type KnowledgeQueryAuthzScope,
} from './query-authz';

const userScope: KnowledgeQueryAuthzScope = {
  tenantId: `t1`,
  userId: `u1`,
  role: `user`,
  knowledgeCollectionIds: [`col-a`],
  allowedDocumentClasses: `all`,
};

describe('query-authz', () => {
  it('denies inaccessible collection', () => {
    const result = authorizeKnowledgeQuery({
      tenantId: `t1`,
      userId: `u1`,
      knowledgeCollectionId: `col-b`,
      resolvedScope: userScope,
    });
    expect(result.allowed).toBe(false);
    expect(result.denials[0]?.code).toBe(`collection_denied`);
  });

  it('builds prisma filter for scoped collections', () => {
    const filter = buildSourceDocumentAuthzFilter(userScope);
    expect(filter.knowledgeCollectionId).toEqual({ in: [`col-a`] });
  });

  it('filters result chunks post-retrieval', () => {
    const filtered = filterChunksByAuthzScope(
      [
        {
          sourceChunkId: `c1`,
          sourceDocumentId: `d1`,
          knowledgeCollectionId: `col-a`,
          documentClass: `pdf`,
        },
        {
          sourceChunkId: `c2`,
          sourceDocumentId: `d2`,
          knowledgeCollectionId: `col-b`,
          documentClass: `pdf`,
        },
      ],
      userScope,
    );
    expect(filtered.rows).toHaveLength(1);
    expect(filtered.filteredCount).toBe(1);
  });
});
