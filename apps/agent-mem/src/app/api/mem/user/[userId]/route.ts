import { NextResponse } from 'next/server';
import { MemServiceValidationError } from '@repo/lib/gentic/mem';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getMemService } from '@/lib/mem-service';

type RouteContext = { params: Promise<{ userId: string }> };

/**
 * Debug: hard-delete all nodes (and touching links via repository) for `tenantId + userId`.
 * §8 — requires **`mem:delete:user`** when **`AGENT_MEM_ALLOWED_SCOPES`** is narrowed (omit env → wildcard `mem:*`).
 */
export async function DELETE(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.DELETE_USER]);
  if (forbidden) return forbidden;

  const { userId } = await context.params;
  const targetUserId = decodeURIComponent(userId);
  const service = getMemService();
  try {
    const { deletedNodes } = await service.deleteAllForUser(
      { tenantId: auth.tenantId, actorType: 'external_api', scopes: [...auth.scopes], traceId: request.headers.get('x-trace-id') ?? undefined },
      targetUserId,
    );

    return NextResponse.json({
      tenantId: auth.tenantId,
      userId: targetUserId,
      deletedNodes,
    });
  } catch (e) {
    if (e instanceof MemServiceValidationError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    throw e;
  }
}
