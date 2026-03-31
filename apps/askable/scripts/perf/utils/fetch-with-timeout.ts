/**
 * Bounded fetch — Node's fetch can ignore AbortSignal in some edge cases; we use AbortController + clearTimeout.
 */

export async function fetchWithTimeout(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (e) {
    const name = e instanceof Error ? e.name : '';
    if (name === 'AbortError' || (e instanceof Error && /aborted/i.test(e.message))) {
      throw new Error(
        `HTTP timed out after ${timeoutMs}ms (${url.slice(0, 120)}${url.length > 120 ? '…' : ''})`
      );
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
