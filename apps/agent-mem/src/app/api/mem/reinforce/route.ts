import { NextResponse } from 'next/server';
import { DEFAULT_REINFORCEMENT_CAP, MemServiceNotFoundError, memReinforceInputSchema } from '@repo/lib/gentic/mem';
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

  const parsed = memReinforceInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const service = getMemService();
  try {
    const { node } = await service.reinforce(
      { tenantId: auth.tenantId, actorType: 'external_api', scopes: [...auth.scopes], traceId: request.headers.get('x-trace-id') ?? undefined },
      { nodeId: parsed.data.nodeId, delta: parsed.data.delta ?? 0.25, cap: parsed.data.cap ?? DEFAULT_REINFORCEMENT_CAP },
    );
    await enqueueMemNodeUpdated(workflowEventForMemNodeUpdated(node, 'reinforce'));
    return NextResponse.json({ node });
  } catch (e) {
    if (e instanceof MemServiceNotFoundError) return NextResponse.json({ error: e.message }, { status: 404 });
    const err = jsonIfMemSpaceError(e);
    if (err) return err;
    throw e;
  }
}
