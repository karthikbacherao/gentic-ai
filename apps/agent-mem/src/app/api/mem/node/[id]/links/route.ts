import { MemServiceNotFoundError, MemServiceValidationError } from '@repo/lib/gentic/mem';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getMemService } from '@/lib/mem-service';

type RouteContext = { params: Promise<{ id: string }> };

/**
 * **`GET ?direction=outgoing|incoming`** (default **outgoing**) — edges from / into **`nodeId`** (graph debug surface).
 */
export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const { id } = await context.params;
  const nodeId = decodeURIComponent(id);

  const url = new URL(request.url);
  const rawDir = url.searchParams.get('direction')?.trim().toLowerCase();
  const service = getMemService();
  try {
    const result = await service.listNodeLinks(
      { tenantId: auth.tenantId, actorType: 'external_api', scopes: [...auth.scopes], traceId: request.headers.get('x-trace-id') ?? undefined },
      {
        nodeId,
        direction: rawDir ? (rawDir as 'incoming' | 'outgoing') : undefined,
      },
    );
    return Response.json(result);
  } catch (e) {
    if (e instanceof MemServiceValidationError) return Response.json({ error: e.message }, { status: 400 });
    if (e instanceof MemServiceNotFoundError) return Response.json({ error: e.message }, { status: 404 });
    throw e;
  }
}
