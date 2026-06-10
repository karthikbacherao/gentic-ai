/** Client-side helpers for Askable operator admin APIs. */

async function parseResponseJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text.trim()) {
    return {};
  }
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(
      res.ok
        ? 'Server returned an invalid response'
        : `Request failed (${res.status})`,
    );
  }
}

export async function adminFetch<T>(
  path: string,
  authHeaders: Record<string, string>,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: {
      ...authHeaders,
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers,
    },
  });
  const json = await parseResponseJson(res);
  if (!res.ok) {
    const message =
      typeof json.error === 'string'
        ? json.error
        : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return json as T;
}
