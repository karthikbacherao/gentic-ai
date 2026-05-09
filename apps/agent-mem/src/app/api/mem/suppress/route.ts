import { NextResponse } from 'next/server';
import { MemServiceNotFoundError, memSuppressInputSchema } from '@repo/lib/gentic/mem';
import { jsonIfMemSpaceError } from '@/lib/mem-space-http';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getMemService } from '@/lib/mem-service';
import { enqueueMemNodeUpdated, workflowEventForMemNodeUpdated } from '@/lib/workflow-stub';

export async function POST(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.WRITE]);
  if (forbidden) return forbidden;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = memSuppressInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const service = getMemService();
  try {
    const { node } = await service.suppress(
      { tenantId: auth.tenantId, actorType: 'external_api', scopes: [...auth.scopes], traceId: request.headers.get('x-trace-id') ?? undefined },
      {
        nodeId: parsed.data.nodeId,
        suppressionScore: parsed.data.suppressionScore,
        suppressUntil: parsed.data.suppressUntil,
        tag: parsed.data.tag ?? 'workflow:suppressed_rest',
      },
    );
    await enqueueMemNodeUpdated(workflowEventForMemNodeUpdated(node, 'suppress'));
    return NextResponse.json({ node });
  } catch (e) {
    if (e instanceof MemServiceNotFoundError) return NextResponse.json({ error: e.message }, { status: 404 });
    const err = jsonIfMemSpaceError(e);
    if (err) return err;
    throw e;
  }
}
