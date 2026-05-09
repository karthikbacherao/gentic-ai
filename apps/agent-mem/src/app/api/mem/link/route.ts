import { MemServiceNotFoundError, MemServiceValidationError, memLinkCreateSchema } from '@repo/lib/gentic/mem';
import { jsonIfMemSpaceError } from '@/lib/mem-space-http';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getMemService } from '@/lib/mem-service';
import { enqueueMemLinkUpserted } from '@/lib/workflow-stub';

/**
 * Upsert **`MemLink`** keyed by **`id`** when provided else random UUID — both endpoints must exist, same **`userId`**, **`server tenant`**.
 */
export async function POST(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.WRITE]);
  if (forbidden) return forbidden;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = memLinkCreateSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const service = getMemService();
  try {
    const { link, fromNode, toNode } = await service.linkUpsert(
      { tenantId: auth.tenantId, actorType: 'external_api', scopes: [...auth.scopes], traceId: request.headers.get('x-trace-id') ?? undefined },
      parsed.data,
    );

    const wfPayload = {
      eventType: 'mem.link.upserted' as const,
      tenantId: auth.tenantId,
      linkId: link.id,
      userId: fromNode.userId,
      relationType: link.relationType,
      fromNodeId: link.fromNodeId,
      toNodeId: link.toNodeId,
      fromSpaceName: fromNode.spaceName,
      toSpaceName: toNode.spaceName,
      weight: link.weight,
    };
    await enqueueMemLinkUpserted(wfPayload);

    return Response.json({ link });
  } catch (e) {
    if (e instanceof MemServiceValidationError) return Response.json({ error: e.message }, { status: 400 });
    if (e instanceof MemServiceNotFoundError) return Response.json({ error: e.message }, { status: 404 });
    const err = jsonIfMemSpaceError(e);
    if (err) return err;
    throw e;
  }
}
