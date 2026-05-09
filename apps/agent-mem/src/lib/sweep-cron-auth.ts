import { timingSafeEqual } from 'node:crypto';
import type { MemAuthSuccess } from './mem-auth';
import { parseAgentMemEnv } from './env';
import { MEM_SCOPE } from './mem-scopes';

function timingSafeBearerEquals(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export type SweepCronAuthResult =
  | { used: false }
  | { used: true; auth: MemAuthSuccess }
  | { used: true; failure: Response };

/**
 * When **`AGENT_MEM_SWEEP_CRON_SECRET`** is set and **`Authorization: Bearer`** matches exactly,
 * authorizes **`POST /api/mem/sweep/recency-decay`** for the given **`X-Tenant-Id`**
 * with scope from **`AGENT_MEM_SWEEP_CRON_SCOPE`** (default **`mem:sweep`**, optional **`mem:*`**).
 * (cron / job runners). Otherwise returns **`used: false`** so the normal Bearer + **`mem:sweep`** path applies.
 */
export function authorizeSweepCron(request: Request): SweepCronAuthResult {
  try {
    const env = parseAgentMemEnv();
    const secret = env.AGENT_MEM_SWEEP_CRON_SECRET;
    if (!secret) return { used: false };

    const authHeader = request.headers.get('authorization');
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!bearer || !timingSafeBearerEquals(bearer, secret)) {
      return { used: false };
    }

    const tenantId = request.headers.get('x-tenant-id')?.trim();
    if (!tenantId) {
      return {
        used: true,
        failure: Response.json({ error: 'X-Tenant-Id header required' }, { status: 400 }),
      };
    }

    if (env.AGENT_MEM_FIXED_TENANT_ID && tenantId !== env.AGENT_MEM_FIXED_TENANT_ID) {
      return {
        used: true,
        failure: Response.json({ error: 'Tenant not authorized for this deployment' }, { status: 403 }),
      };
    }
    const cronScope = env.AGENT_MEM_SWEEP_CRON_SCOPE ?? MEM_SCOPE.SWEEP;

    return {
      used: true,
      auth: {
        tenantId,
        scopes: new Set<string>([cronScope]),
        authKind: 'cron',
      },
    };
  } catch {
    return {
      used: true,
      failure: Response.json(
        { error: 'Server misconfiguration (REDIS_URL / AGENT_MEM_API_TOKEN)' },
        { status: 503 },
      ),
    };
  }
}
