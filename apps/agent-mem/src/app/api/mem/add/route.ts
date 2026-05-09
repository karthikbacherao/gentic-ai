import { NextResponse } from 'next/server';
import { memNodeCreateSchema } from '@repo/lib/gentic/mem';
import { jsonIfMemSpaceError } from '@/lib/mem-space-http';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getMemService } from '@/lib/mem-service';
import { enqueueMemAddedAfterWrite } from '@/lib/workflow-stub';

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

  const parsed = memNodeCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const service = getMemService();
  try {
    const { node } = await service.addNode(
      { tenantId: auth.tenantId, actorType: 'external_api', scopes: [...auth.scopes], traceId: request.headers.get('x-trace-id') ?? undefined },
      parsed.data,
    );

    await enqueueMemAddedAfterWrite({
      eventType: 'mem.node.added',
      tenantId: node.tenantId,
      nodeId: node.id,
      userId: node.userId,
      spaceName: node.spaceName,
      nodeType: node.nodeType,
      schemaVersion: node.schemaVersion,
    });

    return NextResponse.json({ node });
  } catch (e) {
    const err = jsonIfMemSpaceError(e);
    if (err) return err;
    throw e;
  }
}
