import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { scheduleKnowledgeWmDefinitionsEnsure } from '@/lib/admin/knowledge-wm-registration';
import { resolveAdminSessionDetailed } from '@/lib/integrations/admin-session';
import { knowledgeSourceBaseUrl } from '@/lib/admin/service-urls';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function readUpstreamJson(res: Response): Promise<Record<string, unknown>> {
  const text = await res.text();
  if (!text.trim()) {
    return {};
  }
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { error: `Knowledge service returned non-JSON (${res.status})` };
  }
}

const bodySchema = z.object({
  siteRootUrl: z.string().url(),
  knowledgeCollectionId: z.string().optional(),
  collectionKey: z.string().optional(),
  collectionName: z.string().optional(),
  crawlMode: z.enum(['BASIC', 'SITEMAP', 'FULL_SITE']).default('BASIC'),
  maxPages: z.number().int().positive().optional(),
  sourceBindingId: z.string().optional(),
  /** Skip WM definition registration when add-website / tenant switch already registered. */
  skipWmRegistration: z.boolean().optional(),
  /** When false, return immediately after starting crawl WM (discover/fan-out runs async). */
  autoAdvance: z.boolean().optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const auth = await resolveAdminSessionDetailed(request);
    if (auth.ok === false) {
      const { reason } = auth;
      const message =
        reason === `missing_bearer`
          ? 'Missing session. Sign in again.'
          : reason === `invalid_token`
            ? 'Session expired. Sign in again.'
            : reason === `user_not_found`
              ? 'Account not found. Complete sign-up or contact support.'
              : 'Unauthorized';
      console.warn('[admin/knowledge/crawl] auth failed', { reason });
      return NextResponse.json(
        { success: false, error: message, reason },
        { status: 401 },
      );
    }
    const session = auth.session;

    let body: z.infer<typeof bodySchema>;
    try {
      body = bodySchema.parse(await request.json());
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Invalid body', details: error instanceof z.ZodError ? error.issues : undefined },
        { status: 400 },
      );
    }

    if (!body.skipWmRegistration) {
      scheduleKnowledgeWmDefinitionsEnsure(session.tenantId);
    }

    const ks = knowledgeSourceBaseUrl();
    let sourceBindingId = body.sourceBindingId;

    if (!sourceBindingId) {
      const host = new URL(body.siteRootUrl).hostname;
      let bindingRes: Response;
      try {
        bindingRes = await fetch(`${ks}/api/source-bindings`, {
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
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Knowledge service unreachable';
        return NextResponse.json(
          { success: false, error: `Failed to reach knowledge service at ${ks}: ${message}` },
          { status: 502 },
        );
      }

      const bindingJson = await readUpstreamJson(bindingRes);
      const binding = bindingJson.binding as {
        id?: string;
        knowledgeCollectionId?: string;
      } | undefined;
      if (!bindingRes.ok || !binding?.id) {
        const upstreamError =
          typeof bindingJson.error === 'string'
            ? bindingJson.error
            : 'Failed to create source binding';
        return NextResponse.json(
          { success: false, error: upstreamError },
          { status: bindingRes.ok ? 502 : bindingRes.status },
        );
      }
      sourceBindingId = binding.id;
      if (!body.knowledgeCollectionId && binding.knowledgeCollectionId) {
        body = { ...body, knowledgeCollectionId: binding.knowledgeCollectionId };
      }
    }

    let crawlRes: Response;
    try {
      crawlRes = await fetch(`${ks}/api/ingest/crawl`, {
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
          autoAdvance: body.autoAdvance ?? true,
        }),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Knowledge service unreachable';
      return NextResponse.json(
        { success: false, error: `Failed to reach knowledge service at ${ks}: ${message}` },
        { status: 502 },
      );
    }

    const crawlJson = await readUpstreamJson(crawlRes);
    if (!crawlRes.ok) {
      const upstreamError =
        typeof crawlJson.error === 'string' ? crawlJson.error : 'Crawl start failed';
      return NextResponse.json(
        { success: false, error: upstreamError },
        { status: crawlRes.status },
      );
    }

    return NextResponse.json({
      success: true,
      sourceBindingId,
      ...crawlJson,
    });
  } catch (error) {
    console.error('[admin/knowledge/crawl]', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 },
    );
  }
}
