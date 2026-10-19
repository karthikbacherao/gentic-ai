import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { platformError, platformOk } from './errors';
import { resolvePlatformContext, requirePlatformService } from './auth';
import { defaultSchemaForTenant, validatePlatformScope } from './schema';
import type { PlatformAccessContext, PlatformService } from './types';

export type PlatformScope = PlatformAccessContext & {
  schemaName: string;
};

export const PLATFORM_SCOPE_HEADERS = {
  tenantId: 'x-tenant-id',
  schemaName: 'x-pg-schema',
} as const;

export function readScopeHeaders(request: NextRequest): {
  tenantId?: string;
  schemaName?: string;
} {
  const tenantId =
    request.headers.get(PLATFORM_SCOPE_HEADERS.tenantId)?.trim() ||
    request.nextUrl.searchParams.get('tenantId')?.trim() ||
    undefined;
  const schemaName =
    request.headers.get(PLATFORM_SCOPE_HEADERS.schemaName)?.trim() ||
    request.nextUrl.searchParams.get('schema')?.trim() ||
    undefined;
  return { tenantId, schemaName };
}

export function bindPlatformScope(
  request: NextRequest,
  context: PlatformAccessContext,
): { ok: true; scope: PlatformScope } | { ok: false; code: string; error: string } {
  const headers = readScopeHeaders(request);

  const tenantId = headers.tenantId ?? context.tenantId;
  if (headers.tenantId && headers.tenantId !== context.tenantId) {
    return {
      ok: false,
      code: 'scope_mismatch',
      error: 'X-Tenant-Id does not match access token tenant',
    };
  }

  const schemaName =
    headers.schemaName ?? context.schemaName ?? defaultSchemaForTenant(context.tenantId);
  if (headers.schemaName && context.schemaName && headers.schemaName !== context.schemaName) {
    return {
      ok: false,
      code: 'scope_mismatch',
      error: 'X-PG-Schema does not match access token schema',
    };
  }

  const validation = validatePlatformScope(tenantId, schemaName);
  if (validation.ok === false) {
    return { ok: false, code: validation.code, error: validation.error };
  }

  return {
    ok: true,
    scope: {
      ...context,
      tenantId: validation.tenantId,
      schemaName: validation.schemaName,
    },
  };
}

export async function requirePlatformScope(
  request: NextRequest,
  service: PlatformService,
): Promise<PlatformScope | NextResponse> {
  const context = await resolvePlatformContext(request);
  if (!context) {
    return platformError(401, 'unauthorized', 'Missing or invalid platform access token');
  }
  if (!requirePlatformService(context, service)) {
    return platformError(
      403,
      'service_disabled',
      `${service} service is not enabled for this token`,
    );
  }

  const bound = bindPlatformScope(request, context);
  if (bound.ok === false) {
    return platformError(400, bound.code, bound.error);
  }
  return bound.scope;
}

export function scopePayload(
  scope: PlatformScope,
  data: Record<string, unknown>,
): Record<string, unknown> {
  return {
    tenantId: scope.tenantId,
    schemaName: scope.schemaName,
    ...data,
  };
}

export function scopedPlatformOk(
  scope: PlatformScope,
  data: Record<string, unknown>,
  status = 200,
) {
  return platformOk(scopePayload(scope, data), status);
}

export function requirePublicSchema(scope: PlatformScope): NextResponse | null {
  if (scope.schemaName !== 'public') {
    return platformError(
      400,
      'schema_not_supported',
      `This endpoint requires pg schema "public"; got "${scope.schemaName}"`,
    );
  }
  return null;
}
