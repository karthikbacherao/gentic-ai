import { NextRequest } from 'next/server';
import { ZodError } from 'zod';
import { jsonError, jsonOk } from '@/lib/api/errors';
import { resolveRequestScope } from '@/lib/api/tenant';
import { removeItem, updateItem } from '@/lib/items/service';
import type { ItemStatus } from '@/lib/items/types';

export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  const scope = await resolveRequestScope(request);
  if ('error' in scope) {
    return jsonError(400, 'invalid_tenant', scope.error);
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, 'invalid_json', 'Request body must be JSON');
  }

  const patch = typeof body === 'object' && body !== null ? (body as { title?: unknown; status?: unknown }) : {};

  try {
    const item = await updateItem(id, scope.tenantId, {
      title: typeof patch.title === 'string' ? patch.title : undefined,
      status: isItemStatus(patch.status) ? patch.status : undefined,
    });
    if (!item) {
      return jsonError(404, 'not_found', 'Item not found for this tenant');
    }
    return jsonOk({ item });
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError(400, 'validation_error', error.issues[0]?.message || 'Invalid item');
    }
    throw error;
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  const scope = await resolveRequestScope(request);
  if ('error' in scope) {
    return jsonError(400, 'invalid_tenant', scope.error);
  }

  const { id } = await context.params;
  const deleted = await removeItem(id, scope.tenantId);
  if (!deleted) {
    return jsonError(404, 'not_found', 'Item not found for this tenant');
  }
  return jsonOk({ ok: true });
}

function isItemStatus(value: unknown): value is ItemStatus {
  return value === 'open' || value === 'done';
}
