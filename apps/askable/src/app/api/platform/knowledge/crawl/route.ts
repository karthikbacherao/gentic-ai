import { NextRequest } from 'next/server';
import { z } from 'zod';
import {
  knowledgeSourceBaseUrl,
  platformError,
  platformScopeHeaders,
  requirePlatformScope,
  scopedPlatformOk,
  upstreamJson,
} from '@/lib/platform';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const crawlSchema = z.object({
  siteRootUrl: z.string().url(),
  knowledgeCollectionId: z.string().optional(),
  collectionKey: z.string().optional(),
  collectionName: z.string().optional(),
  crawlMode: z.enum(['BASIC', 'SITEMAP', 'FULL_SITE']).default('BASIC'),
  maxPages: z.number().int().positive().optional(),
  sourceBindingId: z.string().optional(),
  autoAdvance: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  const scope = await requirePlatformScope(request, 'knowledge');
  if (scope instanceof Response) return scope;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return platformError(400, 'invalid_json', 'Request body must be JSON');
  }

  const parsed = crawlSchema.safeParse(body);
  if (!parsed.success) {
    return platformError(400, 'validation_error', parsed.error.issues[0]?.message || 'Invalid body');
  }

  const ksBase = knowledgeSourceBaseUrl();
  const upstream = await upstreamJson(`${ksBase}/api/ingest/crawl`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...platformScopeHeaders(scope),
    },
    body: JSON.stringify({
      ...parsed.data,
      tenantId: scope.tenantId,
      schemaName: scope.schemaName,
      userId: scope.userId,
    }),
  });

  if (!upstream.ok) {
    return platformError(upstream.status, 'upstream_error', 'Knowledge crawl request failed');
  }

  return scopedPlatformOk(scope, { result: upstream.body }, 202);
}
