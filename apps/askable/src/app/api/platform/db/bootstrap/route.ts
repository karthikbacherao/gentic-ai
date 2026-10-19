import { NextRequest } from 'next/server';
import {
  bootstrapStarterShapedSchema,
  platformError,
  requirePlatformScope,
  scopedPlatformOk,
} from '@/lib/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST /api/platform/db/bootstrap
 * Creates starter-shaped users/sessions/items tables in the token's pg schema if missing.
 */
export async function POST(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'db');
  if (scope instanceof Response) return scope;

  const result = await bootstrapStarterShapedSchema(scope.schemaName);
  if (!result.success) {
    return platformError(400, 'bootstrap_failed', result.error || 'Could not bootstrap schema');
  }

  return scopedPlatformOk(scope, {
    schemaName: result.schemaName,
    tables: result.tables,
    message: `Bootstrapped starter-shaped tables in ${result.schemaName}`,
  });
}
