import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getWorkflowManagerInstanceStatusIfConfigured } from '@/lib/workflow-manager-client';

type RouteContext = { params: Promise<{ id: string }> };

/** Debug WM status lookup for an instance id (tenant auth required). */
export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const { id } = await context.params;
  const instanceId = decodeURIComponent(id).trim();
  if (!instanceId) {
    return Response.json({ error: 'instance id required' }, { status: 400 });
  }

  const tenantId = new URL(request.url).searchParams.get('tenantId')?.trim();
  const status = await getWorkflowManagerInstanceStatusIfConfigured(instanceId, tenantId || undefined);
  if (!status) {
    return Response.json(
      {
        instanceId,
        configured: !!process.env.AGENT_MEM_WORKFLOW_MANAGER_BASE_URL?.trim(),
        status: null,
      },
      { status: 404 },
    );
  }

  return Response.json({
    instanceId,
    configured: true,
    status,
  });
}
