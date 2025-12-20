import { NextRequest, NextResponse } from 'next/server';
import { buildWidgetConfig } from '@/lib/server/widgetConfig';

const corsHeaders = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET,OPTIONS',
  'access-control-allow-headers': 'Content-Type',
  'cache-control': 'public, max-age=120',
};

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const agentId = searchParams.get('agentId');
  const themeId = searchParams.get('theme');

  const widgetConfig = buildWidgetConfig({ agentId, themeId });

  return new NextResponse(
    JSON.stringify({
      agentId: widgetConfig.agentId,
      themeId: widgetConfig.themeId,
      theme: widgetConfig.theme,
      floatingButton: widgetConfig.floatingButton,
      copy: widgetConfig.copy,
    }),
    {
      headers: {
        'content-type': 'application/json',
        ...corsHeaders,
      },
    },
  );
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: corsHeaders,
  });
}


