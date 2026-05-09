import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { listWorkflowManagerDefinitionsIfConfigured } from '@/lib/workflow-manager-client';

/** Debug WM definition catalogue lookup (tenant auth required). */
export async function GET(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const definitions = await listWorkflowManagerDefinitionsIfConfigured();
  if (!definitions) {
    return Response.json(
      {
        configured: !!process.env.AGENT_MEM_WORKFLOW_MANAGER_BASE_URL?.trim(),
        definitions: null,
      },
      { status: 404 },
    );
  }
  return Response.json({ configured: true, definitions });
}
