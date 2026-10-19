import { NextRequest } from 'next/server';
import {
  platformError,
  requirePlatformScope,
  scopedPlatformOk,
  upstreamJson,
  workflowManagerBaseUrl,
  workflowManagerInstanceDashboardUrl,
  workflowManagerPlatformHeaders,
} from '@/lib/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'workflow');
  if (scope instanceof Response) return scope;

  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return platformError(503, 'service_unavailable', 'WORKFLOW_MANAGER_BASE_URL is not configured');
  }

  const upstream = await upstreamJson(
    `${wmBase}/api/v1/instances?tenantId=${encodeURIComponent(scope.tenantId)}`,
    {
      method: 'GET',
      headers: workflowManagerPlatformHeaders(scope),
    },
  );

  if (!upstream.ok) {
    return platformError(upstream.status, 'upstream_error', 'Could not list workflow instances');
  }

  return scopedPlatformOk(scope, { result: upstream.body });
}

export async function POST(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'workflow');
  if (scope instanceof Response) return scope;

  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return platformError(503, 'service_unavailable', 'WORKFLOW_MANAGER_BASE_URL is not configured');
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = (await request.json()) as Record<string, unknown>;
  } catch {
    return platformError(400, 'invalid_json', 'Request body must be JSON');
  }

  const idempotencyKey = `platform-${scope.tenantId}-${String(payload.definitionKey || 'run')}-${Date.now()}`;
  const upstream = await upstreamJson(`${wmBase}/api/v1/instances`, {
    method: 'POST',
    headers: {
      ...workflowManagerPlatformHeaders(scope),
      'Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      ...payload,
      tenantId: scope.tenantId,
      userId: scope.userId,
      schemaName: scope.schemaName,
    }),
  });

  if (!upstream.ok) {
    return platformError(upstream.status, 'upstream_error', 'Could not start workflow instance');
  }

  const result = upstream.body as { instanceId?: string; id?: string };
  const instanceId = result.instanceId || result.id;
  const dashboardUrl = instanceId ? workflowManagerInstanceDashboardUrl(instanceId) : null;

  return scopedPlatformOk(scope, { result: upstream.body, dashboardUrl }, 201);
}
