import { NextResponse } from 'next/server';
import { askableLlmsTxt } from '@/cms/askable-llms';

export async function GET() {
  return new NextResponse(askableLlmsTxt, {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
