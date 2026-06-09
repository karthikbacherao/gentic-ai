/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module kg/session-init-query.test
 */

import { describe, expect, it } from 'vitest';
import {
  createInMemoryKnowledgeGraphRepository,
  mintKnowledgeNode,
} from './index';
import {
  inferSessionInitRegionCategory,
  runInitialPromptContextQuery,
  runRegionalSummaryQuery,
} from './session-init-query';

const TENANT = 'tenant-a';
const USER = 'u-org';
const SPACE = 'knowledge:org';
const COL = 'col-1';

function adminScope() {
  return {
    tenantId: TENANT,
    userId: USER,
    role: 'admin',
    knowledgeCollectionIds: 'all' as const,
    allowedDocumentClasses: 'all' as const,
  };
}

function summaryNode(id: string, summary: string, regionId: string, updatedAt: string) {
  return mintKnowledgeNode(TENANT, {
    id,
    userId: USER,
    spaceName: SPACE,
    nodeType: 'community_summary',
    content: {
      summary,
      attributes: { documentClass: 'product', fileName: `Doc ${id.slice(0, 4)}` },
    },
    knowledgeCollectionId: COL,
    regionId,
    tags: ['region:summary'],
    source: { type: 'region_summary', refId: 'doc-1', provenance: [] },
    updatedAt,
    createdAt: updatedAt,
    eventTime: updatedAt,
  });
}

describe('session-init-query', () => {
  it('returns recent community summaries within token budget', async () => {
    const repo = createInMemoryKnowledgeGraphRepository();
    await repo.upsertNode(
      summaryNode(
        '11111111-1111-4111-8111-111111111111',
        'Alpha product overview.',
        'region-a',
        '2026-06-07T10:00:00.000Z',
      ),
    );
    await repo.upsertNode(
      summaryNode(
        '22222222-2222-4222-8222-222222222222',
        'Beta services catalog.',
        'region-b',
        '2026-06-06T10:00:00.000Z',
      ),
    );

    const result = await runInitialPromptContextQuery({
      tenantId: TENANT,
      orgUserId: USER,
      scope: adminScope(),
      repo,
      maxRegions: 8,
      maxTokens: 2000,
    });

    expect(result.regions).toHaveLength(2);
    expect(result.regions.map((region) => region.regionId).sort()).toEqual([
      'region-a',
      'region-b',
    ]);
    expect(result.planJson.summariesSelected).toBe(2);
  });

  it('loads a single region summary by regionId', async () => {
    const repo = createInMemoryKnowledgeGraphRepository();
    await repo.upsertNode(
      summaryNode(
        '33333333-3333-4333-8333-333333333333',
        'Policy handbook excerpt.',
        'region-policy',
        '2026-06-07T12:00:00.000Z',
      ),
    );

    const result = await runRegionalSummaryQuery({
      tenantId: TENANT,
      orgUserId: USER,
      regionId: 'region-policy',
      scope: adminScope(),
      repo,
      maxTokens: 500,
    });

    expect(result.region?.content).toContain('Policy handbook');
    expect(result.planJson.queryMode).toBe('regional_summary');
  });

  it('infers product category from documentClass', () => {
    const node = summaryNode(
      '44444444-4444-4444-8444-444444444444',
      'x',
      'region-x',
      '2026-06-07T12:00:00.000Z',
    );
    expect(inferSessionInitRegionCategory(node)).toBe('products');
  });
});
