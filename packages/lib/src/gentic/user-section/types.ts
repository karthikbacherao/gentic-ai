/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module user-section/types
 *
 * Shared TypeScript contracts for the Askable User Section builder:
 * section build results, sizing warnings, and per-block input shapes.
 */

export type { UserSectionSizingConfig, SystemPromptSizingConfig } from './sizing-config';

/** Warning codes emitted when a section exceeds its token budget or is empty. */
export type SectionWarningCode =
  | 'SECTION_OVERFLOW'
  | 'SUBSECTION_OVERFLOW'
  | 'COMBINED_POOL_OVERFLOW'
  | 'EMPTY_SECTION';

/** Structured sizing warning for a single section or combined pool. */
export interface SectionWarning {
  code: SectionWarningCode;
  sectionId: string;
  message: string;
  estimatedTokens: number;
  budgetTokens: number;
}

/** Result of building one user-section block, including sizing metadata. */
export interface SectionBuildResult {
  sectionId: string;
  marker: string;
  text: string;
  wordCount: number;
  estimatedTokens: number;
  budgetTokens: number;
  overflowTokens: number;
  warnings: SectionWarning[];
}

/** Aggregated build telemetry returned with the full User Section. */
export interface UserSectionBuildMetadata {
  blocks: Array<{
    sectionId: string;
    wordCount: number;
    estimatedTokens: number;
    budgetTokens: number;
    overflowTokens: number;
  }>;
  totalEstimatedTokens: number;
  warningCount: number;
  durationMs: number;
}

/** Full assembled User Section with per-block results and warnings. */
export interface UserSectionBuildResult {
  text: string;
  blocks: SectionBuildResult[];
  estimatedTokens: number;
  budgetTokens: number;
  warnings: SectionWarning[];
  metadata: UserSectionBuildMetadata;
}

/** Optional callback for structured overflow warning logs. */
export type SectionWarningLogger = (warning: SectionWarning, context?: Record<string, unknown>) => void;

/** Input for the tenant / agent configuration block. */
export interface TenantSectionInput {
  tenantId: string;
  agentId: string;
  agentConfig: {
    businessContext?: string;
    rolePersona?: string;
    languageInstructions?: string;
    toolBehaviors?: string;
    eCommerceCapabilities?: string;
  };
}

/** Input for real-time date/time and optional industry enrichment. */
export interface RealTimeSectionInput {
  now: Date;
  timezone?: string;
  industry?: string;
  industryRealtime?: string;
}

/** Configuration for future industry-specific real-time queries. */
export interface IndustryRealtimeConfig {
  enabled: boolean;
  searchQueryTemplate?: string;
  summaryQueryTemplate?: string;
}

/** Input for long-term AgentMem context (user profile + past conversations). */
export interface LongTermContextInput {
  userId: string;
  tenantId: string;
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
}

/** Input for short-term session and workflow execution state. */
export interface ShortTermContextInput {
  sessionId: string;
  workflowState?: {
    workflowName: string;
    instanceId: string;
    status: string;
    currentStep?: string;
    pendingActions: string[];
    lastUpdatedAt: string;
  };
  sessionNotes: Array<{
    id: string;
    text: string;
    updatedAt: string;
  }>;
}

/** Knowledge Graph region category for agent knowledge formatting. */
export type AgentKnowledgeCategory =
  | 'business'
  | 'products'
  | 'services'
  | 'policies'
  | 'other';

/** Input for Knowledge Graph digest regions injected as agent knowledge. */
export interface AgentKnowledgeInput {
  tenantId: string;
  agentId: string;
  regions: Array<{
    regionId: string;
    title: string;
    category?: AgentKnowledgeCategory;
    content: string;
    sourceRefs?: string[];
  }>;
}

/** Combined context section inputs (long-term, short-term, agent knowledge). */
export interface ContextSectionInput {
  longTerm: LongTermContextInput;
  shortTerm: ShortTermContextInput;
  agentKnowledge: AgentKnowledgeInput;
}

/** Top-level input for {@link buildUserSection}. */
export interface UserSectionInput {
  tenant: TenantSectionInput;
  realtime: RealTimeSectionInput;
  context: ContextSectionInput;
  industryRealtimeConfig?: IndustryRealtimeConfig;
}

/** Sizing report for system body and guardrails (report-only, no mutation). */
export interface SystemSizingReport {
  systemBody: SectionBuildResult;
  guardrails: SectionBuildResult;
  combinedEstimatedTokens: number;
  warnings: SectionWarning[];
}
