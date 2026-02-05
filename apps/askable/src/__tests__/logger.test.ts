import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('logger utility', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    vi.resetModules();
    process.env = { ...originalEnv, ASKABLE_LOG_LEVEL: 'debug', NODE_ENV: 'development' };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('logs debug messages with prefix when level allows', async () => {
    const consoleDebugSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});

    const { createLogger } = await import('@/lib/utils/logger');
    const logger = createLogger('TestLogger');

    logger.debug('hello', { foo: 'bar' });

    expect(consoleDebugSpy).toHaveBeenCalledWith('[TestLogger] hello', { foo: 'bar' });
  });
});

