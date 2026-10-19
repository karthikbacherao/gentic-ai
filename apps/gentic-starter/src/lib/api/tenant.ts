import { NextRequest } from 'next/server';
import { validateTenantId } from '@/lib/db/tenant-id';
import { getAppTenantId, getConfiguredSchemaName } from '@/lib/db/config';
import { getUserForToken } from '@/lib/auth/service';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { resolveDemoUserId } from '@/lib/constants';

export type RequestScope = {
  tenantId: string;
  userId: string;
  role?: string;
};

export function readHeader(request: NextRequest, name: string): string | undefined {
  const value = request.headers.get(name);
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export async function resolveRequestScope(request: NextRequest): Promise<RequestScope | { error: string }> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (token) {
    const user = await getUserForToken(token);
    if (user) {
      return { tenantId: user.tenantId, userId: user.userId, role: user.role };
    }
  }

  if (process.env.NODE_ENV === 'production') {
    return { error: 'Authentication required' };
  }

  const tenantId = readHeader(request, 'x-tenant-id') || request.nextUrl.searchParams.get('tenantId')?.trim();
  const userId =
    readHeader(request, 'x-user-id') || request.nextUrl.searchParams.get('userId')?.trim() || resolveDemoUserId();

  if (!tenantId) {
    return { error: 'tenantId is required (login session or x-tenant-id)' };
  }

  const appTenant = getAppTenantId();
  const options =
    tenantId.toLowerCase() === appTenant.toLowerCase()
      ? { expectedSchemaName: getConfiguredSchemaName() }
      : undefined;
  const validated = validateTenantId(tenantId, options);
  if (validated.ok === false) {
    return { error: validated.error };
  }

  return { tenantId: validated.tenantId, userId };
}
