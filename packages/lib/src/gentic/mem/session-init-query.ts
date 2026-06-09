/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module mem/session-init-query
 *
 * Session-init AgentMem retrieval for voice/WS User Section assembly (P1X-8).
 * Single round-trip profile: preferences, distilled summaries, outcomes, session notes.
 */

import type { MemNode } from './schema';
import type { MemService, MemServiceContext } from './mem-service';
import { z } from 'zod';

/** Rank weights for session-init keyed reads — recency-first (see voice-agent-mem). */
export const SESSION_INIT_KEYED_RANK_WEIGHTS = {
  relevance: 0,
  recency: 1,
  reinforcement: 0,
  quality: 0,
} as const;

export const memSessionInitInputSchema = z.object({
  userId: z.string().min(1),
  sessionId: z.string().optional(),
  agentId: z.string().optional().nullable(),
  maxTokens: z.number().int().min(100).max(4000).optional().default(1200),
});

export type MemSessionInitInput = z.infer<typeof memSessionInitInputSchema>;

export type MemSessionInitSpaceSpec = {
  spaceName: string;
  limit: number;
  block: 'preferences' | 'distilled' | 'summaries' | 'outcomes' | 'session';
};

/** Fixed session-init space list per AgentMem §2.1 / context builder design §6.c. */
export const DEFAULT_SESSION_INIT_PROFILE: {
  spaces: MemSessionInitSpaceSpec[];
  maxConversationSummaries: number;
  maxStableFacts: number;
  maxSessionNotes: number;
} = {
  spaces: [
    { spaceName: 'profile:preferences', limit: 80, block: 'preferences' },
    { spaceName: 'conversation:distilled', limit: 120, block: 'distilled' },
    { spaceName: 'conversation:summary', limit: 40, block: 'summaries' },
    { spaceName: 'outcomes:history', limit: 40, block: 'outcomes' },
    { spaceName: 'session:short-term', limit: 40, block: 'session' },
  ],
  maxConversationSummaries: 5,
  maxStableFacts: 24,
  maxSessionNotes: 12,
};

export type MemSessionInitPlan = {
  queryProfile: 'session_init';
  spacesQueried: string[];
  nodeCounts: Record<string, number>;
  maxTokens: number;
  estimatedTokens: number;
  overTokenBudget: boolean;
};

export type MemSessionInitLongTermBlock = {
  userSummary?: string;
  conversationSummaries: Array<{
    conversationId: string;
    endedAt?: string;
    summary: string;
  }>;
  stableFacts: Array<{
    id: string;
    text: string;
    importance?: 'high' | 'normal';
  }>;
};

export type MemSessionInitShortTermBlock = {
  sessionNotes: Array<{
    id: string;
    text: string;
    updatedAt: string;
  }>;
};

export type MemSessionInitResult = {
  queryProfile: 'session_init';
  longTerm: MemSessionInitLongTermBlock;
  shortTerm: MemSessionInitShortTermBlock;
  planJson: MemSessionInitPlan;
  latencyMs: number;
};

function nodeText(node: MemNode): string {
  const text = node.content?.text ?? node.content?.summary ?? '';
  return typeof text === 'string' ? text.trim() : '';
}

function tagList(node: MemNode): string[] {
  return Array.isArray(node.tags) ? node.tags : [];
}

function sortByRecencyDesc(nodes: MemNode[]): MemNode[] {
  return [...nodes].sort((a, b) => {
    const ta = Date.parse(String(a.updatedAt ?? a.eventTime ?? a.createdAt ?? 0)) || 0;
    const tb = Date.parse(String(b.updatedAt ?? b.eventTime ?? b.createdAt ?? 0)) || 0;
    return tb - ta;
  });
}

function estimateTokens(text: string): number {
  if (!text) return 0;
  return Math.ceil(text.length / 4);
}

async function keyedQueryNodes(
  service: MemService,
  ctx: MemServiceContext,
  userId: string,
  spaceName: string,
  limit: number,
): Promise<MemNode[]> {
  const raw = await service.query(ctx, {
    mode: 'keyed',
    userId,
    spaceName,
    limit,
    rankWeights: { ...SESSION_INIT_KEYED_RANK_WEIGHTS },
  });
  if (!raw || typeof raw !== 'object' || !('nodes' in raw)) return [];
  const nodes = (raw as { nodes: MemNode[] }).nodes;
  return Array.isArray(nodes) ? nodes : [];
}

function sessionRef(node: MemNode): string | undefined {
  const ref = node.source?.refId;
  if (typeof ref === 'string' && ref.trim()) return ref.trim();
  const attrSession = node.content.attributes?.sessionId;
  if (typeof attrSession === 'string' && attrSession.trim()) return attrSession.trim();
  return undefined;
}

function matchesSession(node: MemNode, sessionId: string | undefined): boolean {
  if (!sessionId?.trim()) return true;
  const ref = sessionRef(node);
  return !ref || ref === sessionId;
}

function mapLongTermBlock(
  nodesByBlock: Record<MemSessionInitSpaceSpec['block'], MemNode[]>,
  profile = DEFAULT_SESSION_INIT_PROFILE,
): MemSessionInitLongTermBlock {
  const prefs = sortByRecencyDesc(nodesByBlock.preferences)
    .filter((n) => n.nodeType === 'preference')
    .map(nodeText)
    .filter(Boolean);
  const uniquePrefs = [...new Set(prefs)].slice(0, profile.maxStableFacts);

  const distilled = nodesByBlock.distilled;
  const facts = sortByRecencyDesc(distilled)
    .filter((n) => n.nodeType === 'distilled_fact')
    .filter((n) => !tagList(n).includes('async:rollup'))
    .map(nodeText)
    .filter(Boolean);
  const uniqueFacts = [...new Set(facts)];

  const outcomes = sortByRecencyDesc(nodesByBlock.outcomes)
    .map(nodeText)
    .filter(Boolean);
  const uniqueOutcomes = [...new Set(outcomes)];

  const stableFacts = [...uniquePrefs, ...uniqueFacts, ...uniqueOutcomes]
    .slice(0, profile.maxStableFacts)
    .map((text, index) => ({
      id: `fact-${index + 1}`,
      text,
      importance: 'normal' as const,
    }));

  const summaryNodes = sortByRecencyDesc([
    ...nodesByBlock.summaries.filter(
      (n) => n.nodeType === 'conversation_summary' || n.nodeType === 'summary',
    ),
    ...distilled.filter(
      (n) => n.nodeType === 'summary' || tagList(n).includes('async:derivation'),
    ),
  ]);

  const conversationSummaries = summaryNodes
    .map((node) => {
      const summary = nodeText(node);
      if (!summary) return null;
      return {
        conversationId: sessionRef(node) ?? node.id,
        endedAt: node.updatedAt,
        summary,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .slice(0, profile.maxConversationSummaries);

  const userSummary =
    uniquePrefs[0] ??
    conversationSummaries[0]?.summary ??
    undefined;

  return {
    userSummary,
    conversationSummaries,
    stableFacts,
  };
}

function mapShortTermBlock(
  sessionNodes: MemNode[],
  sessionId: string | undefined,
  profile = DEFAULT_SESSION_INIT_PROFILE,
): MemSessionInitShortTermBlock {
  const notes = sortByRecencyDesc(sessionNodes)
    .filter((n) => matchesSession(n, sessionId))
    .filter((n) => !tagList(n).includes('raw_turn'))
    .map((node) => {
      const text = nodeText(node);
      if (!text) return null;
      return {
        id: node.id,
        text,
        updatedAt: node.updatedAt,
      };
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)
    .slice(0, profile.maxSessionNotes);

  return { sessionNotes: notes };
}

/**
 * Run session-init AgentMem profile: parallel keyed reads across fixed spaces.
 */
export async function runMemSessionInitQuery(
  service: MemService,
  ctx: MemServiceContext,
  input: MemSessionInitInput,
  profile = DEFAULT_SESSION_INIT_PROFILE,
): Promise<MemSessionInitResult> {
  const started = Date.now();
  const parsed = memSessionInitInputSchema.parse(input);

  const entries = await Promise.all(
    profile.spaces.map(async (spec) => {
      const nodes = await keyedQueryNodes(
        service,
        ctx,
        parsed.userId,
        spec.spaceName,
        spec.limit,
      );
      return [spec.block, nodes] as const;
    }),
  );

  const nodesByBlock = Object.fromEntries(entries) as Record<
    MemSessionInitSpaceSpec['block'],
    MemNode[]
  >;

  const longTerm = mapLongTermBlock(nodesByBlock, profile);
  const shortTerm = mapShortTermBlock(nodesByBlock.session, parsed.sessionId, profile);

  const serialized = JSON.stringify({ longTerm, shortTerm });
  const estimatedTokens = estimateTokens(serialized);
  const maxTokens = parsed.maxTokens ?? 1200;

  const nodeCounts: Record<string, number> = {};
  for (const spec of profile.spaces) {
    nodeCounts[spec.spaceName] = nodesByBlock[spec.block]?.length ?? 0;
  }

  return {
    queryProfile: 'session_init',
    longTerm,
    shortTerm,
    planJson: {
      queryProfile: 'session_init',
      spacesQueried: profile.spaces.map((s) => s.spaceName),
      nodeCounts,
      maxTokens,
      estimatedTokens,
      overTokenBudget: estimatedTokens > maxTokens,
    },
    latencyMs: Date.now() - started,
  };
}
