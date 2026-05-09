import { parseAgentMemEnv } from './env';
import { verifyJwtHs256Payload } from './jwt-hs256';
import {
  parseMemAllowedScopes,
  scopesAfterDeploymentCeiling,
  scopesAllow,
  scopesClaimToSet,
} from './mem-scopes';

export type MemAuthSuccess = {
  tenantId: string;
  scopes: Set<string>;
  authKind: 'static' | 'jwt' | 'cron';
};
export type MemAuthFailure = { response: Response };
export type MemAuthResult = MemAuthSuccess | MemAuthFailure;

function tenantClaimFromPayload(payload: Record<string, unknown>): string | null {
  const tid = payload.tenantId ?? payload.tenant_id;
  return typeof tid === 'string' && tid.trim().length > 0 ? tid.trim() : null;
}

function audienceMatches(audClaim: unknown, expectedAudience: string): boolean {
  if (typeof audClaim === 'string') return audClaim.trim() === expectedAudience;
  if (Array.isArray(audClaim)) return audClaim.some((v) => typeof v === 'string' && v.trim() === expectedAudience);
  return false;
}

/**
 * **`Authorization: Bearer`** may be **`AGENT_MEM_API_TOKEN`** or, when **`AGENT_MEM_JWT_HS256_SECRET`** is set,
 * a valid HS256 JWT whose **`tenantId`** / **`tenant_id`** matches **`X-Tenant-Id`**. Scopes derive from JWT claims
 * (**`scope`**, **`scopes`**, **`permissions`**); absent claims → **`mem:*`** subject to **`AGENT_MEM_ALLOWED_SCOPES`** ceiling.
 */
export function requireMemRequestAuth(request: Request): MemAuthResult {
  try {
    const env = parseAgentMemEnv();
    const authHeader = request.headers.get('authorization');
    const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    if (!bearer) {
      return { response: Response.json({ error: 'Unauthorized' }, { status: 401 }) };
    }

    const tenantIdFromHeader = request.headers.get('x-tenant-id')?.trim();
    if (!tenantIdFromHeader) {
      return { response: Response.json({ error: 'X-Tenant-Id header required' }, { status: 400 }) };
    }

    if (env.AGENT_MEM_FIXED_TENANT_ID && tenantIdFromHeader !== env.AGENT_MEM_FIXED_TENANT_ID) {
      return {
        response: Response.json({ error: 'Tenant not authorized for this deployment' }, { status: 403 }),
      };
    }

    const deploymentCeiling = parseMemAllowedScopes(env.AGENT_MEM_ALLOWED_SCOPES);

    if (bearer === env.AGENT_MEM_API_TOKEN) {
      return { tenantId: tenantIdFromHeader, scopes: deploymentCeiling, authKind: 'static' };
    }

    const secret = env.AGENT_MEM_JWT_HS256_SECRET;
    if (!secret) {
      return { response: Response.json({ error: 'Unauthorized' }, { status: 401 }) };
    }

    const payload = verifyJwtHs256Payload(bearer, secret);
    if (!payload) {
      return { response: Response.json({ error: 'Unauthorized' }, { status: 401 }) };
    }

    if (env.AGENT_MEM_JWT_ISSUER) {
      const iss = payload.iss;
      if (typeof iss !== 'string' || iss.trim() !== env.AGENT_MEM_JWT_ISSUER) {
        return {
          response: Response.json({ error: 'Forbidden', message: 'JWT issuer mismatch' }, { status: 403 }),
        };
      }
    }
    if (env.AGENT_MEM_JWT_AUDIENCE) {
      if (!audienceMatches(payload.aud, env.AGENT_MEM_JWT_AUDIENCE)) {
        return {
          response: Response.json({ error: 'Forbidden', message: 'JWT audience mismatch' }, { status: 403 }),
        };
      }
    }

    const claimTenant = tenantClaimFromPayload(payload);
    if (!claimTenant || claimTenant !== tenantIdFromHeader) {
      return {
        response: Response.json(
          { error: 'Forbidden', message: 'JWT tenantId must match X-Tenant-Id' },
          { status: 403 },
        ),
      };
    }

    const jwtGranted = scopesClaimToSet(payload);

    const effective = scopesAfterDeploymentCeiling(jwtGranted, deploymentCeiling);
    if (!effective || effective.size === 0) {
      return {
        response: Response.json(
          {
            error: 'Forbidden',
            message: 'JWT scopes are empty after applying AGENT_MEM_ALLOWED_SCOPES deployment ceiling',
          },
          { status: 403 },
        ),
      };
    }

    return { tenantId: tenantIdFromHeader, scopes: effective, authKind: 'jwt' };
  } catch {
    return {
      response: Response.json(
        { error: 'Server misconfiguration (REDIS_URL / AGENT_MEM_API_TOKEN)' },
        { status: 503 },
      ),
    };
  }
}

/** Returns a 403 JSON response if `auth` lacks every scope in `required` (AND). */
export function requireMemScopes(auth: MemAuthSuccess, required: readonly string[]): Response | null {
  if (scopesAllow(auth.scopes, required)) return null;
  return Response.json(
    {
      error: 'Forbidden',
      requiredScopes: required,
      message:
        auth.authKind === 'jwt'
          ? 'Insufficient scopes for this JWT (check claims and AGENT_MEM_ALLOWED_SCOPES ceiling)'
          : 'AGENT_MEM_ALLOWED_SCOPES is too restrictive for this route',
    },
    { status: 403 },
  );
}
