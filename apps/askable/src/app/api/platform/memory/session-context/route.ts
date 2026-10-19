import { NextRequest } from 'next/server';
import {
  agentMemAuthHeaders,
  agentMemBaseUrl,
  platformError,
  requirePlatformScope,
  scopedPlatformOk,
  upstreamJson,
} from '@/lib/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'memory');
  if (scope instanceof Response) return scope;

  const body = await request.text();
  const upstream = await upstreamJson(`${agentMemBaseUrl()}/api/mem/session-context`, {
    method: 'POST',
    headers: agentMemAuthHeaders(scope),
    body,
  });

  if (!upstream.ok) {
    const message =
      typeof upstream.body === 'object' &&
      upstream.body !== null &&
      'error' in upstream.body &&
      typeof (upstream.body as { error?: unknown }).error === 'string'
        ? (upstream.body as { error: string }).error
        : 'Memory session-context failed';
    return platformError(upstream.status, 'upstream_error', message);
  }

  return scopedPlatformOk(scope, { result: upstream.body });
}
