import type { SecurityContext } from '@/lib/db';
import { getAppTenantId } from '@/lib/db/config';

/** v0.1: simple header/demo operator context. */
export function resolveStudioContext(request: Request): SecurityContext {
  const tenantId =
    request.headers.get('x-tenant-id')?.trim() || getAppTenantId();
  const userId = request.headers.get('x-user-id')?.trim() || 'studio-operator';
  return { tenantId, userId, role: 'admin' };
}
