/**
 * Shared Next.js route handler for `POST /api/gemini/live-token`.
 *
 * Apps keep their `route.ts` to a re-export:
 *
 *   import { createGeminiLiveTokenHandler } from '@repo/lib/gemini/live-token-route';
 *   export const runtime = 'nodejs';
 *   export const dynamic = 'force-dynamic';
 *   export const POST = createGeminiLiveTokenHandler();
 *
 * Mints a single-use, short-lived Gemini Live ephemeral token for first-party pages (chat,
 * demo, onboarding). Protections: same-origin only (or an explicit allow-list), best-effort
 * per-IP rate limit, `no-store` responses, and no API-key fallback.
 */

import { createGeminiEphemeralToken } from './ephemeral-token';
import type { CreateGeminiEphemeralTokenOptions } from './ephemeral-token';

export type GeminiLiveTokenHandlerOptions = {
  /** Comma-separated extra allowed origins; defaults to env `GEMINI_LIVE_TOKEN_ALLOWED_ORIGINS`. */
  allowedOrigins?: string[];
  /** Max token requests per IP per window. Default 20. */
  maxRequestsPerWindow?: number;
  /** Rate-limit window in ms. Default 60_000. */
  windowMs?: number;
  /** Token lifetime in seconds. Default 600. */
  expireInSeconds?: number;
  /** Seconds a new session may be started. Default 60. */
  newSessionExpireInSeconds?: number;
  /** Override token creation (tests). */
  mint?: (options: CreateGeminiEphemeralTokenOptions) => ReturnType<typeof createGeminiEphemeralToken>;
};

const NO_STORE_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store, max-age=0',
};

function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: NO_STORE_HEADERS });
}

function parseAllowedOrigins(explicit?: string[]): string[] {
  if (explicit) return explicit;
  const raw = process.env.GEMINI_LIVE_TOKEN_ALLOWED_ORIGINS || '';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Exported for tests. Same-origin = Origin host matches Host/X-Forwarded-Host, or explicitly allowed. */
export function isAllowedTokenRequestOrigin(req: Request, allowedOrigins: string[] = []): boolean {
  const origin = req.headers.get('origin');
  const fetchSite = req.headers.get('sec-fetch-site');

  if (!origin) {
    // Browsers always send Origin on POST; allow same-origin fetch metadata only.
    return fetchSite === 'same-origin';
  }
  if (allowedOrigins.includes(origin)) return true;

  let originHost: string;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const requestHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
  return !!requestHost && originHost === requestHost;
}

type Bucket = { count: number; resetAt: number };

export function createGeminiLiveTokenHandler(
  options: GeminiLiveTokenHandlerOptions = {},
): (req: Request) => Promise<Response> {
  const maxRequests = options.maxRequestsPerWindow ?? 20;
  const windowMs = options.windowMs ?? 60_000;
  const expireInSeconds = options.expireInSeconds ?? 600;
  const newSessionExpireInSeconds = options.newSessionExpireInSeconds ?? 60;
  const mint = options.mint ?? createGeminiEphemeralToken;
  // Best-effort, per-instance limiter (Cloud Run scales horizontally); real abuse control stays at the edge.
  const buckets = new Map<string, Bucket>();

  function rateLimited(ip: string): boolean {
    const now = Date.now();
    if (buckets.size > 5000) {
      for (const [key, bucket] of buckets) {
        if (bucket.resetAt <= now) buckets.delete(key);
      }
    }
    const bucket = buckets.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      return false;
    }
    bucket.count += 1;
    return bucket.count > maxRequests;
  }

  return async function POST(req: Request): Promise<Response> {
    if (!isAllowedTokenRequestOrigin(req, parseAllowedOrigins(options.allowedOrigins))) {
      return json({ error: 'Origin not allowed' }, 403);
    }

    const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
    if (rateLimited(ip)) {
      return json({ error: 'Too many requests' }, 429);
    }

    const result = await mint({ expireInSeconds, newSessionExpireInSeconds });
    if (!result.ok) {
      // eslint-disable-next-line no-console
      console.error('[gemini/live-token] Ephemeral token creation failed', {
        reason: result.reason,
        status: result.status,
        message: result.message,
      });
      return json({ error: 'Live token unavailable' }, 503);
    }

    return json({ token: result.token, expiresIn: result.expiresIn }, 200);
  };
}
