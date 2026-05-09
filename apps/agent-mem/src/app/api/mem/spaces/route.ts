import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { parseAgentMemEnv } from '@/lib/env';
import { getMemSpacesApiPayload } from '@/lib/mem-spaces-list';

/** CMS space-name catalogue for the authenticated tenant (debug / dashboards). */
export async function GET(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const env = parseAgentMemEnv();
  return Response.json(
    getMemSpacesApiPayload({
      tenantId: auth.tenantId,
      enforceSpaceAllowlist: env.enforceSpaceAllowlist,
    })
  );
}
