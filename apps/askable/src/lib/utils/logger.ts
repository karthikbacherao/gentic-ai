/**
 * Logger utility for Askable app
 *
 * - Supports log levels: debug < info < warn < error
 * - Level is controlled via:
 *     ASKABLE_LOG_LEVEL = 'debug' | 'info' | 'warn' | 'error' | 'off'
 *   and falls back to NODE_ENV when not set.
 * - In development, you can still completely disable debug (and even info)
 *   logs by setting ASKABLE_LOG_LEVEL to a higher level (e.g. 'warn' or 'error').
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'off';

interface Logger {
  debug: (message: string, ...args: any[]) => void;
  info: (message: string, ...args: any[]) => void;
  warn: (message: string, ...args: any[]) => void;
  error: (message: string, ...args: any[]) => void;
}

const LEVEL_ORDER: Record<Exclude<LogLevel, 'off'>, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function resolveLogLevel(): LogLevel {
  // Use environment variables when available (Next.js / Node),
  // but gracefully fall back when running in pure browser bundles
  // (e.g., tsup-built widgets) where `process` may be undefined.
  let envLevel = '';
  let isDevelopment = false;

  if (typeof process !== 'undefined' && typeof process.env !== 'undefined') {
    envLevel = (process.env.ASKABLE_LOG_LEVEL || '').trim().toLowerCase();
    isDevelopment = process.env.NODE_ENV === 'development';
  }

  if (envLevel === 'debug' || envLevel === 'info' || envLevel === 'warn' || envLevel === 'error' || envLevel === 'off') {
    console.log('envLevel', envLevel);
    return envLevel;
  }

  // Default levels:
  // - development: debug
  // - production: warn
  return isDevelopment ? 'debug' : 'warn';
}

const effectiveLevel: LogLevel = resolveLogLevel();

function getTimestampPrefix(): string {
  if (typeof process === 'undefined' || typeof process.env === 'undefined') return '';
  const wantTs =
    process.env.ASKABLE_LOG_TIMESTAMPS === 'true' ||
    process.env.ASKABLE_LOG_TIMESTAMPS === '1' ||
    process.env.NODE_ENV !== 'production';
  return wantTs ? `${new Date().toISOString()} ` : '';
}

function shouldLog(level: Exclude<LogLevel, 'off'>): boolean {
  if (effectiveLevel === 'off') return false;
  const current = LEVEL_ORDER[effectiveLevel as Exclude<LogLevel, 'off'>];
  const incoming = LEVEL_ORDER[level];
  return incoming >= current;
}

class AskableLogger implements Logger {
  private prefix: string;

  constructor(prefix: string = '') {
    this.prefix = prefix ? `[${prefix}]` : '';
  }

  debug(message: string, ...args: any[]): void {
    if (shouldLog('debug')) {
      console.debug(`${getTimestampPrefix()}${this.prefix} ${message}`, ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    if (shouldLog('info')) {
      console.info(`${getTimestampPrefix()}${this.prefix} ${message}`, ...args);
    }
  }

  warn(message: string, ...args: any[]): void {
    if (shouldLog('warn')) {
      console.warn(`${getTimestampPrefix()}${this.prefix} ${message}`, ...args);
    }
  }

  error(message: string, ...args: any[]): void {
    if (shouldLog('error')) {
      console.error(`${getTimestampPrefix()}${this.prefix} ${message}`, ...args);
    }
  }
}

/**
 * Create a logger instance with an optional prefix
 * @param prefix - Optional prefix for log messages (e.g., 'DemoAgent')
 * @returns Logger instance
 */
export function createLogger(prefix?: string): Logger {
  return new AskableLogger(prefix);
}

/**
 * Default logger instance
 */
export const logger = createLogger();

const MAX_LOG_STRING_LENGTH = 300;

/**
 * Format tool-call args for logging: include values, truncate long strings to avoid huge logs.
 */
export function formatToolCallArgsForLog(
  args: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!args || typeof args !== 'object') return args;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(args)) {
    if (typeof v === 'string') {
      out[k] =
        v.length <= MAX_LOG_STRING_LENGTH
          ? v
          : v.slice(0, MAX_LOG_STRING_LENGTH) + `... (${v.length} chars)`;
    } else if (v !== null && typeof v === 'object') {
      const str = JSON.stringify(v);
      out[k] =
        str.length <= MAX_LOG_STRING_LENGTH
          ? v
          : str.slice(0, MAX_LOG_STRING_LENGTH) + `... (${str.length} chars)`;
    } else {
      out[k] = v;
    }
  }
  return out;
}

