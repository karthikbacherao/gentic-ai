/**
 * Debug logging for assembled voice session system prompts.
 *
 * Emits at `debug` level only — enable with `ASKABLE_LOG_LEVEL=debug`.
 * System and user sections are logged separately to avoid console truncation.
 */
import { createLogger } from '@/lib/utils/logger';

const logger = createLogger('voice-session-prompt');

const USER_SECTION_BOUNDARY = '\n\n\n[USER_SECTION]';

export interface LogVoiceSessionPromptDebugParams {
  source: string;
  sessionId: string;
  siteId: string;
  userId?: string;
  systemSection: string;
  userSection: string;
  /** `build` = after assembly; `gemini_setup` = final text sent to Gemini WS */
  phase?: 'build' | 'gemini_setup';
}

export interface SplitVoiceSessionPromptSectionsResult {
  systemSection: string;
  userSection: string;
}

/**
 * Split a combined session prompt into system + user sections at the canonical boundary.
 */
export function splitVoiceSessionPromptSections(
  fullPrompt: string,
): SplitVoiceSessionPromptSectionsResult {
  const splitAt = fullPrompt.indexOf(USER_SECTION_BOUNDARY);
  if (splitAt < 0) {
    return { systemSection: fullPrompt, userSection: '' };
  }
  return {
    systemSection: fullPrompt.slice(0, splitAt),
    userSection: fullPrompt.slice(splitAt + USER_SECTION_BOUNDARY.length - '[USER_SECTION]'.length),
  };
}

function baseLogContext(params: LogVoiceSessionPromptDebugParams) {
  return {
    source: params.source,
    phase: params.phase ?? 'build',
    sessionId: params.sessionId,
    siteId: params.siteId,
    userId: params.userId,
    systemSectionLength: params.systemSection.length,
    userSectionLength: params.userSection.length,
    promptLength: params.systemSection.length + params.userSection.length,
  };
}

/**
 * Log system and user sections separately for debugging.
 */
export function logVoiceSessionPromptDebug(params: LogVoiceSessionPromptDebugParams): void {
  const context = baseLogContext(params);

  logger.debug('voice_session.init.system_section', {
    ...context,
    systemSection: params.systemSection,
  });

  logger.debug('voice_session.init.user_section', {
    ...context,
    userSection: params.userSection,
  });
}
