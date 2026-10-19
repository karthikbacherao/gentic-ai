import { NextRequest } from 'next/server';
import { requirePlatformScope, scopedPlatformOk } from '@/lib/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Validate a Gentic platform access token (or admin bearer) and return tenant scope. */
export async function GET(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'login');
  if (scope instanceof Response) return scope;

  return scopedPlatformOk(scope, {
    userId: scope.userId,
    email: scope.email,
    role: scope.role,
    services: scope.services,
  });
}
