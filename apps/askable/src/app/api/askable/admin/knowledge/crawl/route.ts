import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { knowledgeSourceBaseUrl } from '@/lib/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  siteRootUrl: z.string().url(),
  knowledgeCollectionId: z.string().optional(),
  collectionKey: z.string().optional(),
  collectionName: z.string().optional(),
  crawlMode: z.enum(['BASIC', 'SITEMAP', 'FULL_SITE']).default('BASIC'),
  maxPages: z.number().int().positive().optional(),
  sourceBindingId: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch (error) {
    return NextResponse.json(
      { success: false, error: 'Invalid body', details: error instanceof z.ZodError ? error.issues : undefined },
      { status: 400 },
    );
  }

  const ks = knowledgeSourceBaseUrl();
  let sourceBindingId = body.sourceBindingId;

  if (!sourceBindingId) {
    const host = new URL(body.siteRootUrl).hostname;
    const bindingRes = await fetch(`${ks}/api/source-bindings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tenantId: session.tenantId,
        userId: session.userId,
        sourceType: 'WEBSITE_URL',
        recordId: host,
        sourceId: host,
        canonicalUrl: body.siteRootUrl,
        knowledgeCollectionId: body.knowledgeCollectionId,
        collectionKey: body.collectionKey ?? 'website',
        collectionName: body.collectionName ?? 'Website Sources',
        crawlMode: body.crawlMode,
        maxPages: body.maxPages,
      }),
    });
    const bindingJson = await bindingRes.json();
    if (!bindingRes.ok || !bindingJson.binding?.id) {
      return NextResponse.json(
        { success: false, error: bindingJson.error ?? 'Failed to create source binding' },
        { status: bindingRes.status },
      );
    }
    sourceBindingId = bindingJson.binding.id as string;
  }

  const crawlRes = await fetch(`${ks}/api/ingest/crawl`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      tenantId: session.tenantId,
      userId: session.userId,
      siteRootUrl: body.siteRootUrl,
      crawlMode: body.crawlMode,
      maxPages: body.maxPages,
      sourceBindingId,
      knowledgeCollectionId: body.knowledgeCollectionId,
      startWm: true,
      autoAdvance: true,
    }),
  });

  const crawlJson = await crawlRes.json();
  if (!crawlRes.ok) {
    return NextResponse.json(
      { success: false, error: crawlJson.error ?? 'Crawl start failed' },
      { status: crawlRes.status },
    );
  }

  return NextResponse.json({
    success: true,
    sourceBindingId,
    ...crawlJson,
  });
}
