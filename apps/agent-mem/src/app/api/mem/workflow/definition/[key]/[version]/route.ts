import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getWorkflowManagerDefinitionIfConfigured } from '@/lib/workflow-manager-client';

type RouteContext = { params: Promise<{ key: string; version: string }> };

/** Debug WM single definition lookup by key/version (tenant auth required). */
export async function GET(request: Request, context: RouteContext): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const { key, version } = await context.params;
  const decodedKey = decodeURIComponent(key).trim();
  const decodedVersion = decodeURIComponent(version).trim();
  if (!decodedKey || !decodedVersion) {
    return Response.json({ error: 'key and version are required' }, { status: 400 });
  }

  const tenantId = new URL(request.url).searchParams.get('tenantId')?.trim();
  const definition = await getWorkflowManagerDefinitionIfConfigured(decodedKey, decodedVersion, tenantId);
  if (!definition) {
    return Response.json(
      {
        configured: !!process.env.AGENT_MEM_WORKFLOW_MANAGER_BASE_URL?.trim(),
        key: decodedKey,
        version: decodedVersion,
        definition: null,
      },
      { status: 404 },
    );
  }
  return Response.json({ configured: true, definition });
}
