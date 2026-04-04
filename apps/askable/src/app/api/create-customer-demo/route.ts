import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { uncacheOptionsForModel } from '@repo/prisma-extension-redis';
import redis from '@/lib/redis';
import { buildDemoSystemPrompt, type LegacyDemoConfig } from '@/lib/demo/buildDemoSystemPrompt';

const EXTERNAL_CREATE_DEMO_URL = process.env.CREATE_DEMO_AGENT_URL ?? 'https://www.gentic.in/api/create-demo-agent';
const EXTERNAL_GET_CONFIG_BASE = process.env.GET_AGENT_CONFIG_BASE ?? 'https://gentic.in';
const AGENT_CONFIG_CACHE_PREFIX = 'agent-config:';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const body = await req.json();
    const { url, source, email, company } = body;
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ success: false, message: 'URL is required' }, { status: 400 });
    }

    const createPayload: Record<string, string> = { url: url.trim() };
    if (source) createPayload.source = source;
    if (email) createPayload.email = email;
    if (company) createPayload.company = company;

    const createRes = await fetch(EXTERNAL_CREATE_DEMO_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(createPayload),
    });

    const createData =
      typeof createRes.json === 'function'
        ? await createRes.json().catch(() => ({}))
        : {};
    if (!createRes.ok) {
      return NextResponse.json(
        { success: false, message: createData.message ?? createData.error ?? 'Failed to create demo' },
        { status: createRes.status >= 400 ? createRes.status : 500 }
      );
    }

    if (!createData.success) {
      return NextResponse.json(
        { success: false, message: createData.message ?? 'Demo creation failed' },
        { status: 400 }
      );
    }

    const slug = (createData.slug ?? createData.agentId) as string;
    if (!slug) {
      return NextResponse.json(
        { success: false, message: 'External API did not return slug or agentId' },
        { status: 500 }
      );
    }

    const baseResponse = {
      success: true,
      slug,
      demoUrl: `/demo/${slug}`,
      agentId: slug,
      message: createData.message ?? 'Demo created successfully',
    };

    try {
      const configUrl = `${EXTERNAL_GET_CONFIG_BASE}/api/get-agent-config/${slug}`;
      const configRes = await fetch(configUrl);
      if (!configRes.ok) {
        return NextResponse.json({ ...baseResponse, message: 'Demo created; config fetch failed' }, { status: 200 });
      }

      const legacyConfig = (await configRes.json()) as LegacyDemoConfig & {
        desktopScreenshotUrl?: string;
        mobileScreenshotUrl?: string;
        screenshot_url?: string;
        original_url?: string;
      };

      const systemPrompt = buildDemoSystemPrompt(legacyConfig);
      const desktopScreenshotUrl = legacyConfig.desktopScreenshotUrl ?? legacyConfig.screenshot_url ?? '';
      const mobileScreenshotUrl = legacyConfig.mobileScreenshotUrl ?? '';
      const originalUrl = legacyConfig.original_url ?? url;
      const businessName = legacyConfig.business_info?.business_name ?? slug;
      const languageCode =
        legacyConfig.agent_persona?.voice_parameters?.language_code ??
        legacyConfig.agent_persona?.locale ??
        'en-IN';

      const configuration = {
        systemPrompt,
        languageCode,
        allowedDomains: [] as string[],
        desktopScreenshotUrl,
        mobileScreenshotUrl,
        original_url: originalUrl,
        businessName,
        slug,
        isLegacyAgent: false,
        dataCollection: true,
      };

      await prisma.askbAgent.upsert({
        where: { id: slug },
        create: {
          id: slug,
          tenantId: slug,
          userId: 'demo-system',
          name: businessName,
          type: 'demo',
          status: 'active',
          knowledgeSourceIds: [],
          configuration,
        },
        update: {
          name: businessName,
          status: 'active',
          configuration,
          updatedAt: new Date(),
        },
        ...uncacheOptionsForModel(prisma, { model: 'AskbAgent', id: slug }),
      });

      const cacheKey = `${AGENT_CONFIG_CACHE_PREFIX}${slug}`;
      await redis.del(cacheKey).catch(() => {});
    } catch (dbOrConfigError) {
      console.error('[create-customer-demo] DB/config step failed:', dbOrConfigError);
      return NextResponse.json(baseResponse, { status: 200 });
    }

    return NextResponse.json(baseResponse);
  } catch (error: unknown) {
    console.error('[create-customer-demo]', error);
    const message = error instanceof Error ? error.message : 'An error occurred';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
