import { requireMemRequestAuth, requireMemScopes } from '@/lib/mem-auth';
import { MEM_SCOPE } from '@/lib/mem-scopes';
import { getRedis } from '@/lib/redis';
import { loadSweepProgress } from '@/lib/sweep-checkpoint-redis';

/**
 * **`GET ?userId=`** — read saved **incremental** recency sweep cursor (if any).
 * Distinct from **`GET …/sweep/last`**, which is the last **completed** run only.
 */
export async function GET(request: Request): Promise<Response> {
  const auth = requireMemRequestAuth(request);
  if ('response' in auth) return auth.response;
  const forbidden = requireMemScopes(auth, [MEM_SCOPE.READ]);
  if (forbidden) return forbidden;

  const url = new URL(request.url);
  const userId = url.searchParams.get('userId')?.trim();
  if (!userId) {
    return Response.json({ error: 'Missing userId query parameter' }, { status: 400 });
  }

  const progress = await loadSweepProgress(getRedis(), auth.tenantId, userId);
  if (!progress) {
    return Response.json({ progress: null }, { status: 404 });
  }
  return Response.json({ progress });
}
