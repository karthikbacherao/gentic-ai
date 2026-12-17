/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module gemini/live-logger
 *
 * Tiny prefixed console logger shared by the Gemini Live hooks, so each hook
 * does not need a console suppression comment on every log call.
 */

export interface LiveLogger {
  debug: (...args: unknown[]) => void;
  warn: (...args: unknown[]) => void;
  error: (...args: unknown[]) => void;
}

/* eslint-disable no-console -- this module is the single console boundary */

/**
 * Builds a console logger that tags every line with a fixed prefix.
 *
 * @param prefix - Tag such as `[useGeminiLiveText]`; expected non-empty.
 * @returns Logger whose methods forward to the matching console method.
 *
 * Side effects: each returned method writes to the console when called.
 */
export function createLiveLogger(prefix: string): LiveLogger {
  return {
    debug: (...args) => console.debug(prefix, ...args),
    warn: (...args) => console.warn(prefix, ...args),
    error: (...args) => console.error(prefix, ...args),
  };
}

/* eslint-enable no-console */
