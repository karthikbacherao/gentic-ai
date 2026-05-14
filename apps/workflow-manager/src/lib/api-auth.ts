import { NextResponse, type NextRequest } from 'next/server';
import { getWorkflowManagerApiToken, requireAuthForRead } from '@/lib/env';

function bearerToken(request: NextRequest): string | null {
  const h = request.headers.get('authorization');
  if (!h?.toLowerCase().startsWith('bearer ')) return null;
  return h.slice(7).trim() || null;
}

/** True when no API token is configured, or the request presents the expected Bearer token. */
export function isWorkflowManagerBearerAuthorized(request: NextRequest): boolean {
  const expected = getWorkflowManagerApiToken();
  if (!expected) return true;
  const got = bearerToken(request);
  return got === expected;
}

export function assertCanMutate(request: NextRequest): NextResponse | null {
  const expected = getWorkflowManagerApiToken();
  if (!expected) return null;
  if (!isWorkflowManagerBearerAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return null;
}

/**
 * **`POST /api/v1/workflow-completions`**: when `WORKFLOW_MANAGER_API_TOKEN` is set, allow either Bearer
 * or a **public HITL** path: `type === 'HITL_RESOLVED'` with **`resumeToken`** (validated against the
 * latest `HITL_REQUESTED` row). All other completion types still require Bearer.
 */
export function assertWorkflowCompletionAuthorized(
  request: NextRequest,
  body: { type: string; stepId?: string | null; resumeToken?: string | null },
): NextResponse | null {
  if (isWorkflowManagerBearerAuthorized(request)) return null;
  const expected = getWorkflowManagerApiToken();
  if (!expected) return null;
  const isPublicHitl =
    body.type === 'HITL_RESOLVED' &&
    Boolean(body.stepId?.trim()) &&
    typeof body.resumeToken === 'string' &&
    body.resumeToken.trim().length > 0;
  if (isPublicHitl) return null;
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export function assertCanRead(request: NextRequest): NextResponse | null {
  if (!requireAuthForRead()) return null;
  return assertCanMutate(request);
}
