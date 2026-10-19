import type { NextRequest } from 'next/server';
import type { SecurityContext } from '@repo/database/service';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { assertUserMayAccessTenant } from '@/lib/admin/tenant-registry';
import { resolvePlatformAccessToken } from './access-token';
import { defaultSchemaForTenant } from './schema';
import type { PlatformAccessContext, PlatformService } from './types';

export function readBearerToken(request: NextRequest): string | null {
  const authHeader = request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

export function isPlatformAccessToken(token: string): boolean {
  return token.startsWith('gpt_');
}

export function readProvisionSecret(request: NextRequest): boolean {
  const expected = process.env.PLATFORM_PROVISION_SECRET?.trim();
  if (!expected) return false;
  const token = readBearerToken(request);
  return token === expected;
}

export async function resolvePlatformContext(
  request: NextRequest,
): Promise<PlatformAccessContext | null> {
  const bearer = readBearerToken(request);
  if (!bearer) return null;

  if (isPlatformAccessToken(bearer)) {
    return resolvePlatformAccessToken(bearer);
  }

  const session = await resolveAdminSession(request);
  if (!session) return null;

  const requestedTenantId = request.nextUrl.searchParams.get('tenantId')?.trim();
  const tenantId = requestedTenantId || session.tenantId;

  try {
    await assertUserMayAccessTenant(tenantId, session.userId, session.email);
  } catch {
    return null;
  }

  return {
    tenantId,
    schemaName: defaultSchemaForTenant(tenantId),
    userId: session.userId,
    email: session.email,
    role: session.role,
    services: ['login', 'db', 'memory', 'agent', 'workflow', 'knowledge'],
    tokenId: 'admin-session',
  };
}

export function requirePlatformService(
  context: PlatformAccessContext,
  service: PlatformService,
): boolean {
  return context.services.includes(service);
}

export function toDatabaseSecurityContext(context: PlatformAccessContext): SecurityContext {
  return {
    userId: context.userId,
    tenantId: context.tenantId,
    permissions: ['*:manage'],
    isAuthenticated: true,
    userRole: context.role || 'admin',
    companyId: context.tenantId,
  };
}
