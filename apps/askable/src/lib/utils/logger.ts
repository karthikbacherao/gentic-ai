/**
 * Logger utility for Askable app
 * - Debug logs only in development
 * - Production only logs critical errors and important events
 */

const isDevelopment = process.env.NODE_ENV === 'development';

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface Logger {
  debug: (message: string, ...args: any[]) => void;
  info: (message: string, ...args: any[]) => void;
  warn: (message: string, ...args: any[]) => void;
  error: (message: string, ...args: any[]) => void;
}

class AskableLogger implements Logger {
  private prefix: string;

  constructor(prefix: string = '') {
    this.prefix = prefix ? `[${prefix}]` : '';
  }

  debug(message: string, ...args: any[]): void {
    if (isDevelopment) {
      console.debug(`${this.prefix} ${message}`, ...args);
    }
  }

  info(message: string, ...args: any[]): void {
    // Info logs are always shown (important events)
    console.info(`${this.prefix} ${message}`, ...args);
  }

  warn(message: string, ...args: any[]): void {
    // Warnings are always shown (important events)
    console.warn(`${this.prefix} ${message}`, ...args);
  }

  error(message: string, ...args: any[]): void {
    // Errors are always shown (critical)
    console.error(`${this.prefix} ${message}`, ...args);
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

