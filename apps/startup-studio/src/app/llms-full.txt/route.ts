import { NextResponse } from 'next/server';
import { launchOsLlmsFullTxt } from '@/cms/launchos-llms';

export async function GET() {
  return new NextResponse(launchOsLlmsFullTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
