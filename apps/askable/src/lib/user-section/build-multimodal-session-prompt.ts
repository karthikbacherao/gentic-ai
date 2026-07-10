/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/build-multimodal-session-prompt
 *
 * Session-init system prompt for live-api-multimodal (text-primary) sessions.
 */

import type { LeadsQualConfig, PreSalesConfig } from '@/lib/db/agentConfig';
import { createLogger } from '@/lib/utils/logger';
import { buildLegacyUserSupplements } from '@/lib/utils/system-prompt';
import { sanitizeVoiceMemUserId, type VoiceAgentMemMergeContext } from '@/lib/voice-agent-mem';
import { buildSystemSection } from '@/prompts/builder';
import { reportSystemPromptSizing } from '@/prompts/report-system-sizing';
import { buildAgentSessionUserSection } from './build-agent-session-user-section';
import { fetchAgentPromptContext } from './fetch-agent-prompt-context';
import { logVoiceSessionPromptDebug } from './log-voice-session-prompt-debug';

const logger = createLogger('multimodal-session-prompt');

/** System-prompt block: agent must acknowledge tool calls in text (no spoken hold phrases). */
export const TOOL_CALL_TEXT_UX_INSTRUCTION = `[TOOL_CALL_TEXT_UX]
Before you invoke any tool, tell the user briefly in text that you are handling their request and it may take a few seconds. After the tool completes, confirm the outcome in text. Do not assume the tool succeeded without checking the tool response.`;

/** Live camera / screen-share context for multimodal sessions (Phase 3). */
export const LIVE_VISION_CONTEXT_INSTRUCTION = `[LIVE_VISION_CONTEXT]
The user may share a live camera feed or their screen at about one frame per second. Describe what you see concisely when it helps answer their question. Distinguish camera (user environment) from screen share (UI/content on their display). If the feed is unclear or paused, ask the user to adjust or reshare.`;

export interface BuildMultimodalSessionSystemPromptParams {
  siteId: string;
  sessionId: string;
  userId: string;
  leadsQualConfig?: LeadsQualConfig | null;
  preSalesConfig?: PreSalesConfig | null;
  presalesContext?: string | null;
  mergeCtx?: VoiceAgentMemMergeContext;
}

/**
 * Build the full multimodal/widget text session system prompt with sized User Section context.
 */
export async function buildMultimodalSessionSystemPrompt(
  params: BuildMultimodalSessionSystemPromptParams,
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
      source: params.mergeCtx?.source ?? 'multimodal_proxy',
    },
  });

  const supplements = buildLegacyUserSupplements({
    leadsQualConfig: params.leadsQualConfig,
    preSalesConfig: params.preSalesConfig,
    presalesContext: params.presalesContext,
  });

  const userSection = await buildAgentSessionUserSection({
    siteId: params.siteId,
    sessionId: params.sessionId,
    userId: memUserId,
    promptContext,
    warnLogger: (event, payload) => logger.warn(event, payload),
  });

  const durationMs = Date.now() - t0;
  logger.info('multimodal_agent_mem.setup.context_ms', {
    durationMs,
    hasUserSection: Boolean(userSection),
    memUserId,
    siteId: params.mergeCtx?.siteId ?? params.siteId,
    source: params.mergeCtx?.source ?? 'multimodal_proxy',
    userSectionTokens: userSection?.estimatedTokens ?? 0,
    warningCount: userSection?.warnings.length ?? 0,
    promptRole: promptContext.role,
    promptIndustry: promptContext.industry,
  });

  const userSectionText = userSection?.text ?? '[USER_SECTION]\n\n[USER_SECTION: context unavailable.]';
  const userSectionWithSupplements = supplements
    ? `${userSectionText}\n\n\n${supplements}`
    : userSectionText;

  const prompt = [
    systemSection,
    userSectionWithSupplements,
    TOOL_CALL_TEXT_UX_INSTRUCTION,
    LIVE_VISION_CONTEXT_INSTRUCTION,
  ].join('\n\n\n');

  logVoiceSessionPromptDebug({
    source: params.mergeCtx?.source ?? 'multimodal_proxy',
    phase: 'build',
    sessionId: params.sessionId,
    siteId: params.siteId,
    userId: memUserId,
    systemSection,
    userSection: userSectionWithSupplements,
  });

  return prompt;
}
