/** Timestamped console logs for long-running E2E steps (with optional heartbeat). */

export type E2eStepLogger = {
  step: (message: string) => void;
  withHeartbeat: <T>(label: string, run: () => Promise<T>, intervalMs?: number) => Promise<T>;
};

export function createE2eStepLogger(prefix = '[e2e]'): E2eStepLogger {
  const startedAt = Date.now();

  const step = (message: string) => {
    const elapsedSec = Math.round((Date.now() - startedAt) / 1000);
    console.log(`${prefix} +${elapsedSec}s ${message}`);
  };

  const withHeartbeat = async <T>(
    label: string,
    run: () => Promise<T>,
    intervalMs = 10_000,
  ): Promise<T> => {
    step(`begin: ${label}`);
    const timer = setInterval(() => {
      const elapsedSec = Math.round((Date.now() - startedAt) / 1000);
      console.log(`${prefix} +${elapsedSec}s still waiting: ${label}`);
    }, intervalMs);
    try {
      const result = await run();
      step(`done: ${label}`);
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      step(`failed: ${label} — ${message}`);
      throw error;
    } finally {
      clearInterval(timer);
    }
  };

  return { step, withHeartbeat };
}
