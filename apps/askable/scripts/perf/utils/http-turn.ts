import { fetchWithTimeout } from './fetch-with-timeout';

export interface HttpTurnTiming {
  status: number;
  responseFirstByteMs: number;
  turnEndToEndMs: number;
  bodyText: string;
}

/**
 * Measures both first-byte and full-body timing for one HTTP request.
 */
export async function measureHttpTurn(
  url: string,
  init: RequestInit | undefined,
  timeoutMs: number
): Promise<HttpTurnTiming> {
  const t0 = Date.now();
  const res = await fetchWithTimeout(url, init, timeoutMs);

  let firstByteMs = Date.now() - t0;
  const body = res.body;
  const chunks: Uint8Array[] = [];
  if (body) {
    const reader = body.getReader();
    const first = await reader.read();
    firstByteMs = Date.now() - t0;
    if (!first.done) {
      chunks.push(first.value);
    }
    if (!first.done) {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        chunks.push(chunk.value);
      }
    }
  }

  const bodyText = chunks.length
    ? new TextDecoder().decode(
        chunks.length === 1 ? chunks[0] : concatUint8(chunks)
      )
    : '';

  const e2eMs = Date.now() - t0;
  return {
    status: res.status,
    responseFirstByteMs: firstByteMs,
    turnEndToEndMs: e2eMs,
    bodyText,
  };
}

function concatUint8(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}
