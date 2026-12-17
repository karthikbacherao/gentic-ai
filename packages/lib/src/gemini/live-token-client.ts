/**
 * Browser helpers for Gemini Live ephemeral tokens (T12).
 *
 * Hooks never read a long-lived key from `NEXT_PUBLIC_*`; they call {@link fetchGeminiLiveToken}
 * (or are handed a token by the host page) and build the client via {@link buildLiveGenAIOptions}.
 */

export const DEFAULT_GEMINI_LIVE_TOKEN_ENDPOINT = '/api/gemini/live-token';

/** Fetch a single-use ephemeral token from the app's `/api/gemini/live-token` route. */
export async function fetchGeminiLiveToken(
  endpoint: string = DEFAULT_GEMINI_LIVE_TOKEN_ENDPOINT,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const res = await fetchImpl(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`Could not obtain Gemini Live token (HTTP ${res.status})`);
  }
  const data = (await res.json()) as { token?: string };
  if (!data.token) {
    throw new Error('Could not obtain Gemini Live token (empty response)');
  }
  return data.token;
}

/** Options for `new GoogleGenAI(...)`. Ephemeral tokens (`auth_tokens/...`) require the v1alpha API. */
export function buildLiveGenAIOptions(token: string): {
  apiKey: string;
  httpOptions?: { apiVersion: string };
} {
  return token.startsWith('auth_tokens/')
    ? { apiKey: token, httpOptions: { apiVersion: 'v1alpha' } }
    : { apiKey: token };
}
