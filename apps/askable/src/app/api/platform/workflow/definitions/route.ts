import { NextRequest } from 'next/server';
import { filterTenantWorkflowDefinitions } from '@/lib/admin/tenant-workflows';
import {
  platformError,
  requirePlatformScope,
  scopedPlatformOk,
  upstreamJson,
  workflowManagerBaseUrl,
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
    `${wmBase}/api/v1/definitions?tenantId=${encodeURIComponent(scope.tenantId)}`,
    {
      method: 'GET',
      headers: workflowManagerPlatformHeaders(scope),
    },
  );

  if (!upstream.ok) {
    return platformError(upstream.status, 'upstream_error', 'Could not list workflow definitions');
  }

  const body = upstream.body as { definitions?: unknown[] };
  const definitions = filterTenantWorkflowDefinitions(
    (body.definitions || []) as Array<{ definitionKey: string; workflowClass?: string | null }>,
  );
  return scopedPlatformOk(scope, { definitions });
}

export async function POST(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'workflow');
  if (scope instanceof Response) return scope;

  const wmBase = workflowManagerBaseUrl();
  if (!wmBase) {
    return platformError(503, 'service_unavailable', 'WORKFLOW_MANAGER_BASE_URL is not configured');
  }

  const body = await request.text();
  const upstream = await upstreamJson(`${wmBase}/api/v1/definitions`, {
    method: 'POST',
    headers: workflowManagerPlatformHeaders(scope),
    body,
  });

  if (!upstream.ok) {
    return platformError(upstream.status, 'upstream_error', 'Workflow definition request failed');
  }

  return scopedPlatformOk(scope, { result: upstream.body }, 201);
}
