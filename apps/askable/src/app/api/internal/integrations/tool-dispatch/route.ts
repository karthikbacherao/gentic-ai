import { NextRequest, NextResponse } from 'next/server';
import type { IntegrationToolDispatchRequest } from '@repo/integrations/skills';
import { IntegrationUnknownToolError } from '@repo/integrations/skills';
import {
  IntegrationConnectionAmbiguousError,
  IntegrationConnectionRequiredError,
} from '@repo/integrations/runner';

import { getIntegrationPullSyncStack } from '@/lib/integrations/pull-sync-stack';
import { authorizeIntegrationWorker } from '@/lib/integrations/worker-auth';

export const runtime = `nodejs`;
export const dynamic = `force-dynamic`;

/**
 * POST: Agent-runtime tool dispatch → integration runner (H10, §11).
 */
export async function POST(request: NextRequest): Promise<NextResponse> {

  const authFailure = authorizeIntegrationWorker(request);
  if (authFailure) {
    return authFailure;
  }

  let body: IntegrationToolDispatchRequest;
  try {
    body = (await request.json()) as IntegrationToolDispatchRequest;
  } catch {
    return NextResponse.json({ error: `Invalid JSON` }, { status: 400 });
  }

  if (!body.tenantId || !body.toolName || !body.args) {
    return NextResponse.json(
      { error: `tenantId, toolName, and args are required` },
      { status: 400 },
    );
  }

  try {
    const stack = getIntegrationPullSyncStack();
    const data = await stack.toolDispatcher.dispatch(body);
    return NextResponse.json({ success: true, data });
  } catch (err) {
    if (err instanceof IntegrationUnknownToolError) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    if (
      err instanceof IntegrationConnectionRequiredError ||
      err instanceof IntegrationConnectionAmbiguousError
    ) {
      return NextResponse.json({ error: err.message }, { status: 409 });
    }
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: message }, { status: 500 });
  }

}
