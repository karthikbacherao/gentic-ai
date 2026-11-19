/**
 * Parse a fetch Response as JSON without throwing the cryptic
 * `Unexpected token '<'` when Cloud Run / Next returns an HTML error page.
 */
export async function readJsonResponse<T = unknown>(response: Response): Promise<T> {
  const text = await response.text();
  const trimmed = text.trim();
  if (!trimmed) return {} as T;
  if (trimmed.startsWith('<')) {
    throw new Error(
      `API returned HTML (${response.status}) instead of JSON — check the route deploy, auth session, and Cloud Run timeout/logs.`,
    );
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error(`API returned non-JSON (${response.status}): ${trimmed.slice(0, 160)}`);
  }
}
