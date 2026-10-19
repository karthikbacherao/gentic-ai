import { NextRequest } from 'next/server';
import type { DatabaseOperation, SecurityContext } from '@repo/database/service';
import {
  executePlatformDbOperation,
  listAllowedDbTables,
  listStarterDbTables,
  platformError,
  platformOk,
  requirePlatformScope,
  scopedPlatformOk,
  toDatabaseSecurityContext,
} from '@/lib/platform';
import type { PlatformScope } from '@/lib/platform/scope';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return platformOk({
    tables: listAllowedDbTables('public'),
    starterTables: listStarterDbTables(),
    defaultSchema: 'public',
    starterSchema: 'gentic_starter',
    starterShapedSchemas:
      'Any dedicated product schema (e.g. gentic_starter, startup_finance_dashboard) with users/sessions/items tables',
    scopeHeaders: ['X-Tenant-Id', 'X-PG-Schema'],
  });
}

function resolveOperationSecurityContext(
  scope: PlatformScope,
  payload: Record<string, unknown>,
): SecurityContext | { error: string } {
  const raw = payload.securityContext;
  if (!raw || typeof raw !== 'object') {
    return toDatabaseSecurityContext(scope);
  }

  const candidate = raw as Record<string, unknown>;
  const tenantId = typeof candidate.tenantId === 'string' ? candidate.tenantId.trim() : '';
  const userId = typeof candidate.userId === 'string' ? candidate.userId.trim() : '';

  if (!tenantId || !userId) {
    return { error: 'securityContext requires tenantId and userId' };
  }
  if (tenantId !== scope.tenantId) {
    return { error: 'securityContext.tenantId must match the platform token tenant' };
  }

  return {
    userId,
    tenantId,
    permissions: ['*:manage'],
    isAuthenticated: true,
    userRole: typeof candidate.role === 'string' ? candidate.role : scope.role || 'admin',
    companyId: tenantId,
  };
}

export async function POST(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'db');
  if (scope instanceof Response) return scope;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return platformError(400, 'invalid_json', 'Request body must be JSON');
  }

  const payload = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
  if (!payload.operation || !payload.table) {
    return platformError(400, 'validation_error', 'Missing required fields: operation and table');
  }

  const operation: DatabaseOperation = {
    operation: payload.operation as DatabaseOperation['operation'],
    table: String(payload.table),
    data: payload.data as DatabaseOperation['data'],
    where: payload.where as DatabaseOperation['where'],
    updateData: payload.updateData as DatabaseOperation['updateData'],
    include: payload.include as DatabaseOperation['include'],
    orderBy: payload.orderBy as DatabaseOperation['orderBy'],
    take: typeof payload.take === 'number' ? payload.take : undefined,
    skip: typeof payload.skip === 'number' ? payload.skip : undefined,
  };

  const operationContext = resolveOperationSecurityContext(scope, payload);
  if ('error' in operationContext) {
    return platformError(400, 'validation_error', operationContext.error);
  }

  const result = await executePlatformDbOperation(
    operation,
    operationContext,
    scope.schemaName,
  );
  if (!result.success) {
    return platformError(400, 'db_error', result.error || 'Database operation failed');
  }
  return scopedPlatformOk(scope, {
    data: result.data,
    ...('metadata' in result ? { metadata: result.metadata } : {}),
  });
}
