import { NextResponse } from 'next/server';
import { getAskableMcpServerCard, mcpDiscoveryHeaders } from '@/lib/agentic/mcp-manifest';

export async function GET() {
  return NextResponse.json(getAskableMcpServerCard(), {
    status: 200,
    headers: mcpDiscoveryHeaders(),
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: mcpDiscoveryHeaders() });
}
