/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module kg/session-init-query
 *
 * Session-init Knowledge Graph queries for voice/WS User Section assembly (P1X-7).
 * Loads `community_summary` region digests without hybrid chunk retrieval.
 */

import type { KnowledgeQueryAuthzScope } from './query-authz';
import type { KnowledgeGraphRepository } from './repository';
import type { KnowledgeNode } from './schema';
import { DEFAULT_KNOWLEDGE_GRAPH_SCHEMA } from './knowledge-graph-schema';

export type SessionInitRegionCategory =
  | 'business'
  | 'products'
  | 'services'
  | 'policies'
  | 'other';

export type SessionInitRegionDigest = {
  regionId: string;
  title: string;
  category: SessionInitRegionCategory;
  content: string;
  sourceRefs?: string[];
  nodeId: string;
  updatedAt: string;
};

export type SessionInitQueryPlan = {
  queryMode: 'initial_prompt_context' | 'regional_summary';
  orgSpaceName: string;
  maxRegions: number;
  maxTokens: number;
  regionId?: string;
  summariesConsidered: number;
  summariesSelected: number;
  estimatedTokens: number;
  overTokenBudget: boolean;
};

export type InitialPromptContextResult = {
  queryMode: 'initial_prompt_context';
  regions: SessionInitRegionDigest[];
  planJson: SessionInitQueryPlan;
  latencyMs: number;
};

export type RegionalSummaryResult = {
  queryMode: 'regional_summary';
  region: SessionInitRegionDigest | null;
  planJson: SessionInitQueryPlan;
  latencyMs: number;
};

export type RunInitialPromptContextInput = {
  tenantId: string;
  orgUserId: string;
  scope: KnowledgeQueryAuthzScope;
  repo: KnowledgeGraphRepository;
  maxRegions?: number;
  maxTokens?: number;
  knowledgeCollectionId?: string | null;
  orgSpaceName?: string;
  summaryNodeType?: string;
};

export type RunRegionalSummaryInput = {
  tenantId: string;
  orgUserId: string;
  regionId: string;
  scope: KnowledgeQueryAuthzScope;
  repo: KnowledgeGraphRepository;
  maxTokens?: number;
  knowledgeCollectionId?: string | null;
  orgSpaceName?: string;
  summaryNodeType?: string;
};

const DEFAULT_MAX_REGIONS = 8;
const DEFAULT_MAX_TOKENS = 2_000;

/**
 * Approximate token count for session-init budgeting (chars / 4).
 */
export function estimateSessionInitTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Infer agent-knowledge category from summary node metadata.
 */
export function inferSessionInitRegionCategory(
  node: KnowledgeNode,
): SessionInitRegionCategory {
  const docClass = String(node.content.attributes?.documentClass ?? '').toLowerCase();
  if (docClass.includes('product') || node.tags.some((t) => t.includes('product'))) {
    return 'products';
  }
  if (docClass.includes('service') || node.tags.some((t) => t.includes('service'))) {
    return 'services';
  }
  if (docClass.includes('policy') || docClass.includes('compliance')) {
    return 'policies';
  }
  if (
    docClass.includes('business') ||
    docClass.includes('about') ||
    docClass.includes('company')
  ) {
    return 'business';
  }
  return 'other';
}

function summaryText(node: KnowledgeNode): string {
  return node.content.summary?.trim() || node.content.text?.trim() || '';
}

function regionTitle(node: KnowledgeNode): string {
  const fileName = node.content.attributes?.fileName;
  if (typeof fileName === 'string' && fileName.trim()) {
    return fileName.trim();
  }
  const summary = summaryText(node);
  if (summary.length > 0) {
    return summary.slice(0, 80);
  }
  return `Region ${(node.regionId ?? node.id).slice(0, 8)}`;
}

function isCollectionAllowed(
  scope: KnowledgeQueryAuthzScope,
  collectionId: string | null | undefined,
): boolean {
  if (!collectionId) return true;
  if (scope.knowledgeCollectionIds === 'all') return true;
  return scope.knowledgeCollectionIds.includes(collectionId);
}

function mapSummaryNode(node: KnowledgeNode): SessionInitRegionDigest {
  const content = summaryText(node);
  const regionId = node.regionId ?? node.id;
  const sourceDocumentId = node.sourceDocumentId ?? node.source?.refId;
  return {
    regionId,
    title: regionTitle(node),
    category: inferSessionInitRegionCategory(node),
    content,
    sourceRefs: sourceDocumentId ? [String(sourceDocumentId)] : undefined,
    nodeId: node.id,
    updatedAt: node.updatedAt,
  };
}

/**
 * List and rank `community_summary` nodes authorized for the tenant scope.
 */
export async function listAuthorizedCommunitySummaries(
  input: Pick<
    RunInitialPromptContextInput,
    'tenantId' | 'orgUserId' | 'scope' | 'repo' | 'knowledgeCollectionId' | 'orgSpaceName' | 'summaryNodeType'
  >,
): Promise<KnowledgeNode[]> {
  const orgSpaceName = input.orgSpaceName ?? DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.orgSpaceName;
  const summaryNodeType =
    input.summaryNodeType ?? DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.regions.regionalSummaryNodeType;

  const nodes = await input.repo.listNodesInSpace(
    input.tenantId,
    input.orgUserId,
    orgSpaceName,
    {
      limit: 500,
      nodeTypes: [summaryNodeType],
      knowledgeCollectionId: input.knowledgeCollectionId ?? undefined,
    },
  );

  return nodes
    .filter((node) => isCollectionAllowed(input.scope, node.knowledgeCollectionId))
    .filter((node) => summaryText(node).length > 0)
    .sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
}

/**
 * Session-init query: top N regional `community_summary` digests for User Section KG block.
 */
export async function runInitialPromptContextQuery(
  input: RunInitialPromptContextInput,
): Promise<InitialPromptContextResult> {
  const started = Date.now();
  const maxRegions = input.maxRegions ?? DEFAULT_MAX_REGIONS;
  const maxTokens = input.maxTokens ?? DEFAULT_MAX_TOKENS;

  const summaries = await listAuthorizedCommunitySummaries(input);
  const selectedNodes = summaries.slice(0, maxRegions);

  const regions: SessionInitRegionDigest[] = [];
  let tokenSum = 0;
  for (const node of selectedNodes) {
    const digest = mapSummaryNode(node);
    const tokens = estimateSessionInitTokens(digest.content);
    if (regions.length > 0 && tokenSum + tokens > maxTokens) {
      break;
    }
    regions.push(digest);
    tokenSum += tokens;
  }

  const planJson: SessionInitQueryPlan = {
    queryMode: 'initial_prompt_context',
    orgSpaceName: input.orgSpaceName ?? DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.orgSpaceName,
    maxRegions,
    maxTokens,
    summariesConsidered: summaries.length,
    summariesSelected: regions.length,
    estimatedTokens: tokenSum,
    overTokenBudget: tokenSum > maxTokens,
  };

  return {
    queryMode: 'initial_prompt_context',
    regions,
    planJson,
    latencyMs: Date.now() - started,
  };
}

/**
 * Session-init query: single region digest by `regionId`.
 */
export async function runRegionalSummaryQuery(
  input: RunRegionalSummaryInput,
): Promise<RegionalSummaryResult> {
  const started = Date.now();
  const maxTokens = input.maxTokens ?? DEFAULT_MAX_TOKENS;

  const summaries = await listAuthorizedCommunitySummaries(input);
  const match =
    summaries.find((node) => node.regionId === input.regionId) ??
    summaries.find((node) => node.id === input.regionId) ??
    null;

  let region: SessionInitRegionDigest | null = null;
  if (match) {
    region = mapSummaryNode(match);
    if (estimateSessionInitTokens(region.content) > maxTokens) {
      region = {
        ...region,
        content: region.content.slice(0, maxTokens * 4),
      };
    }
  }

  const planJson: SessionInitQueryPlan = {
    queryMode: 'regional_summary',
    orgSpaceName: input.orgSpaceName ?? DEFAULT_KNOWLEDGE_GRAPH_SCHEMA.orgSpaceName,
    maxRegions: 1,
    maxTokens,
    regionId: input.regionId,
    summariesConsidered: summaries.length,
    summariesSelected: region ? 1 : 0,
    estimatedTokens: region ? estimateSessionInitTokens(region.content) : 0,
    overTokenBudget: region
      ? estimateSessionInitTokens(region.content) > maxTokens
      : false,
  };

  return {
    queryMode: 'regional_summary',
    region,
    planJson,
    latencyMs: Date.now() - started,
  };
}
