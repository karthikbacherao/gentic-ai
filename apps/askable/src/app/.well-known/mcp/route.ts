import { NextResponse } from 'next/server';
import { getAskableMcpManifest, mcpDiscoveryHeaders } from '@/lib/agentic/mcp-manifest';

export async function GET() {
  return NextResponse.json(getAskableMcpManifest(), {
    status: 200,
    headers: mcpDiscoveryHeaders(),
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: mcpDiscoveryHeaders() });
}
