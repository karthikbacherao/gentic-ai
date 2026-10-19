import { NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { jsonError, jsonOk } from '@/lib/api/errors';
import { resolveRequestScope } from '@/lib/api/tenant';
import { createItem, listItems } from '@/lib/items/service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const scope = await resolveRequestScope(request);
  if ('error' in scope) {
    return jsonError(400, 'invalid_tenant', scope.error);
  }

  return jsonOk({ items: await listItems(scope.tenantId) });
}

export async function POST(request: NextRequest) {
  const scope = await resolveRequestScope(request);
  if ('error' in scope) {
    return jsonError(400, 'invalid_tenant', scope.error);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'invalid_json', 'Request body must be JSON');
  }

  const title = typeof body === 'object' && body !== null ? (body as { title?: unknown }).title : undefined;

  try {
    const item = await createItem({
      tenantId: scope.tenantId,
      userId: scope.userId,
      title: typeof title === 'string' ? title : '',
    });
    return jsonOk({ item }, 201);
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError(400, 'validation_error', error.issues[0]?.message || 'Invalid item');
    }
    throw error;
  }
}
