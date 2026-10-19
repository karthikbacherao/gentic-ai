import { NextResponse } from 'next/server';
import { getAskableOpenApiDocument } from '@/lib/agentic/openapi';

export async function GET() {
  return NextResponse.json(getAskableOpenApiDocument(), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
