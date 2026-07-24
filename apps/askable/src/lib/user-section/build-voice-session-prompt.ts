/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/build-voice-session-prompt
 *
 * Session-init system prompt: hierarchical System Section + User Section (KG + Mem) + legacy supplements.
 */

import type { HandoffConfig, LeadsQualConfig, PreSalesConfig } from '@/lib/db/agentConfig';
import { createLogger } from '@/lib/utils/logger';
import { buildLegacyUserSupplements } from '@/lib/utils/system-prompt';
import { sanitizeVoiceMemUserId, type VoiceAgentMemMergeContext } from '@/lib/voice-agent-mem';
import { buildSystemSection } from '@/prompts/builder';
import { reportSystemPromptSizing } from '@/prompts/report-system-sizing';
import { buildAgentSessionUserSection } from './build-agent-session-user-section';
import { fetchAgentPromptContext } from './fetch-agent-prompt-context';
import { logVoiceSessionPromptDebug } from './log-voice-session-prompt-debug';
import { TOOL_CALL_VOICE_UX_INSTRUCTION } from '@/lib/gemini-live/live-audio';

const logger = createLogger('voice-session-prompt');

export interface BuildVoiceSessionSystemPromptParams {
  siteId: string;
  sessionId: string;
  userId: string;
  leadsQualConfig?: LeadsQualConfig | null;
  preSalesConfig?: PreSalesConfig | null;
  presalesContext?: string | null;
  enableHandoff?: boolean;
  handoffConfig?: HandoffConfig | null;
  mergeCtx?: VoiceAgentMemMergeContext;
}

/**
 * Build the full voice/widget session system prompt with sized User Section context.
 *
 * System + guardrails use `@/prompts/builder` (`buildSystemSection`); user context uses
 * `@repo/lib/gentic/user-section`.
 */
export async function buildVoiceSessionSystemPrompt(
  params: BuildVoiceSessionSystemPromptParams,
): Promise<string> {
  const memUserId = sanitizeVoiceMemUserId(params.userId);
  const t0 = Date.now();

  const promptContext = await fetchAgentPromptContext(params.siteId);
  const systemSection = buildSystemSection(promptContext);

  reportSystemPromptSizing(promptContext, {
    warnLogger: (event, payload) => logger.warn(event, payload),
    logContext: {
      siteId: params.siteId,
      sessionId: params.sessionId,
      source: params.mergeCtx?.source ?? 'voice_proxy',
    },
  });

  const supplements = buildLegacyUserSupplements({
    leadsQualConfig: params.leadsQualConfig,
    preSalesConfig: params.preSalesConfig,
    presalesContext: params.presalesContext,
    enableHandoff: params.enableHandoff,
    handoffConfig: params.handoffConfig,
  });

  const userSection = await buildAgentSessionUserSection({
    siteId: params.siteId,
    sessionId: params.sessionId,
    userId: memUserId,
    promptContext,
    warnLogger: (event, payload) => logger.warn(event, payload),
  });

  const durationMs = Date.now() - t0;
  const hasContextBlocks = Boolean(
    userSection?.blocks.some(
      (block) =>
        block.sectionId === 'long_term_context' ||
        block.sectionId === 'short_term_context' ||
        block.sectionId === 'agent_knowledge',
    ),
  );

  logger.info('voice_agent_mem.setup.context_ms', {
    durationMs,
    hasUserSection: Boolean(userSection),
    hasContextBlocks,
    memUserId,
    siteId: params.mergeCtx?.siteId ?? params.siteId,
    source: params.mergeCtx?.source ?? 'voice_proxy',
    userSectionTokens: userSection?.estimatedTokens ?? 0,
    warningCount: userSection?.warnings.length ?? 0,
    promptRole: promptContext.role,
    promptIndustry: promptContext.industry,
  });

  const userSectionText = userSection?.text ?? '[USER_SECTION]\n\n[USER_SECTION: context unavailable.]';
  const userSectionWithSupplements = supplements
    ? `${userSectionText}\n\n\n${supplements}`
    : userSectionText;

  const prompt = [systemSection, userSectionWithSupplements, TOOL_CALL_VOICE_UX_INSTRUCTION].join('\n\n\n');

  logVoiceSessionPromptDebug({
    source: params.mergeCtx?.source ?? 'voice_proxy',
    phase: 'build',
    sessionId: params.sessionId,
    siteId: params.siteId,
    userId: memUserId,
    systemSection,
    userSection: userSectionWithSupplements,
  });

  return prompt;
}
