import { NextResponse } from 'next/server';
import { launchOsLlmsTxt } from '@/cms/launchos-llms';

export async function GET() {
  return new NextResponse(launchOsLlmsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
