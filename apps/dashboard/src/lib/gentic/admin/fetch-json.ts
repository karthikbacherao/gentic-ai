/** Parse a fetch Response body as JSON; surfaces empty or invalid bodies clearly. */
export async function parseJsonResponse<T extends Record<string, unknown>>(
  response: Response,
): Promise<T> {
  const text = await response.text();
  if (!text.trim()) {
    throw new Error(
      response.ok
        ? `Empty response from ${response.url || 'API'}`
        : `Request failed (${response.status}) with empty body`,
    );
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      `Invalid JSON from ${response.url || 'API'} (${response.status}): ${text.slice(0, 120)}`,
    );
  }
}
