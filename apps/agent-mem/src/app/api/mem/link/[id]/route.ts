import { MemServiceNotFoundError } from '@repo/lib/gentic/mem';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getMemService } from '@/lib/mem-service';
import { enqueueMemLinkDeleted } from '@/lib/workflow-stub';

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.WRITE]);
  if (forbidden) return forbidden;

  const { id } = await context.params;
  const linkId = decodeURIComponent(id);
  const service = getMemService();

  try {
    const deleted = await service.deleteLink(
      { tenantId: auth.tenantId, actorType: 'external_api', scopes: [...auth.scopes], traceId: request.headers.get('x-trace-id') ?? undefined },
      linkId,
    );

    await enqueueMemLinkDeleted({
      eventType: 'mem.link.deleted',
      tenantId: auth.tenantId,
      linkId: deleted.link.id,
      userId: deleted.userId,
      relationType: deleted.link.relationType,
      fromNodeId: deleted.link.fromNodeId,
      toNodeId: deleted.link.toNodeId,
      fromSpaceName: deleted.fromSpaceName,
      toSpaceName: deleted.toSpaceName,
    });

    return Response.json({ ok: true, id: linkId });
  } catch (e) {
    if (e instanceof MemServiceNotFoundError) return Response.json({ error: e.message }, { status: 404 });
    throw e;
  }
}
