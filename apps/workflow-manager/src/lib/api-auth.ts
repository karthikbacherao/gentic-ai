import { NextResponse, type NextRequest } from 'next/server';
import { verifyJwtHs256Payload } from '@repo/lib/gentic/jwt-hs256-verify';
import {
  getWorkflowManagerApiToken,
  getWorkflowManagerJwtAudience,
  getWorkflowManagerJwtHs256Secret,
  getWorkflowManagerJwtIssuer,
  getWorkflowManagerMetricsScrapeToken,
  isWorkflowManagerApiAuthConfigured,
  requireAuthForRead,
} from '@/lib/env';

function bearerToken(request: NextRequest): string | null {
  const h = request.headers.get('authorization');
  if (!h?.toLowerCase().startsWith('bearer ')) return null;
  return h.slice(7).trim() || null;
}

function jwtPayloadMatchesIssuerAudience(payload: Record<string, unknown>): boolean {
  const issuer = getWorkflowManagerJwtIssuer();
  if (issuer) {
    const iss = payload.iss;
    if (typeof iss !== 'string' || iss.trim() !== issuer) return false;
  }
  const audience = getWorkflowManagerJwtAudience();
  if (audience) {
    const aud = payload.aud;
    if (typeof aud === 'string') {
      if (aud.trim() !== audience) return false;
    } else if (Array.isArray(aud)) {
      if (!aud.some((a) => typeof a === 'string' && a.trim() === audience)) return false;
    } else {
      return false;
    }
  }
  return true;
}

function isWorkflowManagerJwtBearerAuthorized(token: string): boolean {
  const secret = getWorkflowManagerJwtHs256Secret();
  if (!secret) return false;
  const payload = verifyJwtHs256Payload(token, secret);
  if (!payload) return false;
  return jwtPayloadMatchesIssuerAudience(payload);
}

/**
 * True when no mutating auth is configured, or the request presents the static Bearer token
 * or a valid HS256 JWT when **`WORKFLOW_MANAGER_JWT_HS256_SECRET`** is set (**W4**).
 */
export function isWorkflowManagerBearerAuthorized(request: NextRequest): boolean {
  if (!isWorkflowManagerApiAuthConfigured()) return true;
  const got = bearerToken(request);
  if (!got) return false;
  const expected = getWorkflowManagerApiToken();
  if (expected && got === expected) return true;
  if (isWorkflowManagerJwtBearerAuthorized(got)) return true;
  return false;
}

export function assertCanMutate(request: NextRequest): NextResponse | null {
  if (!isWorkflowManagerApiAuthConfigured()) return null;
  if (!isWorkflowManagerBearerAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

/**
 * **`POST /api/v1/workflow-completions`**: when mutating auth is configured, allow Bearer (static or JWT),
 * or a **public HITL** path: `type === 'HITL_RESOLVED'` with **`resumeToken`** (validated downstream).
 * All other completion types still require Bearer when auth is configured.
 */
export function assertWorkflowCompletionAuthorized(
  request: NextRequest,
  body: { type: string; stepId?: string | null; resumeToken?: string | null },
): NextResponse | null {
  if (!isWorkflowManagerApiAuthConfigured()) return null;
  if (isWorkflowManagerBearerAuthorized(request)) return null;
  const isPublicHitl =
    body.type === 'HITL_RESOLVED' &&
    Boolean(body.stepId?.trim()) &&
    typeof body.resumeToken === 'string' &&
    body.resumeToken.trim().length > 0;
  if (isPublicHitl) return null;
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export function assertCanRead(request: NextRequest): NextResponse | null {
  if (!requireAuthForRead()) return null;
  return assertCanMutate(request);
}

/**
 * **W16** — internal Prometheus scrape: allow dedicated **`X-WM-Metrics-Token`** when **`WORKFLOW_MANAGER_METRICS_SCRAPE_TOKEN`**
 * is set; otherwise require the same mutating auth as other **`/api/v1/internal/*`** routes.
 */
export function assertInternalMetricsAuthorized(request: NextRequest): NextResponse | null {
  const scrape = getWorkflowManagerMetricsScrapeToken();
  if (scrape) {
    const got = request.headers.get('x-wm-metrics-token')?.trim();
    if (got && got === scrape) return null;
  }
  return assertCanMutate(request);
}
