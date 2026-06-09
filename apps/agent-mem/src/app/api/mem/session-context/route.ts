/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module agent-mem/session-context/route
 *
 * Session-init AgentMem profile for User Section assembly (P1X-8).
 */

import { NextResponse } from 'next/server';
import { memSessionInitInputSchema, runMemSessionInitQuery } from '@repo/lib/gentic/mem';
import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { jsonIfMemSpaceError } from '@/lib/mem-space-http';
import { getMemService } from '@/lib/mem-service';

export async function POST(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.QUERY]);
  if (forbidden) return forbidden;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = memSessionInitInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const service = getMemService();
  try {
    const result = await runMemSessionInitQuery(
      service,
      {
        tenantId: auth.tenantId,
        actorType: 'external_api',
        scopes: [...auth.scopes],
        traceId: request.headers.get('x-trace-id') ?? undefined,
      },
      parsed.data,
    );
    return NextResponse.json({ success: true, ...result });
  } catch (e) {
    const err = jsonIfMemSpaceError(e);
    if (err) return err;
    throw e;
  }
}
