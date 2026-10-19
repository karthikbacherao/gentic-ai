import { NextResponse } from 'next/server';
import {
  ASKABLE_MCP_PROTOCOL_VERSION,
  ASKABLE_MCP_TOOLS,
  getAskableMcpToolResult,
  mcpDiscoveryHeaders,
} from '@/lib/agentic/mcp-manifest';

type JsonRpcRequest = {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
};

function jsonRpcResult(id: string | number | null | undefined, result: unknown) {
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    result,
  };
}

function jsonRpcError(id: string | number | null | undefined, code: number, message: string) {
  return {
    jsonrpc: '2.0',
    id: id ?? null,
    error: { code, message },
  };
}

/**
 * Minimal Streamable HTTP MCP endpoint for discovery handshake + public tools.
 * Spec: POST JSON-RPC; clients may send MCP-Protocol-Version.
 */
export async function POST(req: Request) {
  const protocolVersion = req.headers.get('mcp-protocol-version') || ASKABLE_MCP_PROTOCOL_VERSION;

  let body: JsonRpcRequest;
  try {
    body = (await req.json()) as JsonRpcRequest;
  } catch {
    return NextResponse.json(jsonRpcError(null, -32700, 'Parse error'), {
      status: 400,
      headers: mcpDiscoveryHeaders(),
    });
  }

  const method = body.method || '';
  const id = body.id;

  if (method === 'initialize') {
    return NextResponse.json(
      jsonRpcResult(id, {
        protocolVersion,
        capabilities: {
          tools: {},
          resources: {},
        },
        serverInfo: {
          name: 'askable-gentic-ai',
          title: 'Askable by Gentic AI MCP',
          version: '1.0.0',
        },
        instructions:
          'Public Askable discovery MCP. Use tools to retrieve product and developer resource URLs.',
      }),
      { status: 200, headers: mcpDiscoveryHeaders() }
    );
  }

  if (method === 'notifications/initialized' || method === 'initialized') {
    return new NextResponse(null, { status: 202, headers: mcpDiscoveryHeaders() });
  }

  if (method === 'tools/list') {
    return NextResponse.json(jsonRpcResult(id, { tools: ASKABLE_MCP_TOOLS }), {
      status: 200,
      headers: mcpDiscoveryHeaders(),
    });
  }

  if (method === 'tools/call') {
    const name = typeof body.params?.name === 'string' ? body.params.name : '';
    const payload = getAskableMcpToolResult(name);
    if (!payload) {
      return NextResponse.json(jsonRpcError(id, -32601, `Unknown tool: ${name}`), {
        status: 200,
        headers: mcpDiscoveryHeaders(),
      });
    }
    return NextResponse.json(
      jsonRpcResult(id, {
        content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
        structuredContent: payload,
      }),
      { status: 200, headers: mcpDiscoveryHeaders() }
    );
  }

  if (method === 'resources/list') {
    return NextResponse.json(
      jsonRpcResult(id, {
        resources: [
          {
            uri: 'askable://llms.txt',
            name: 'Askable llms.txt',
            mimeType: 'text/plain',
            description: 'LLM content map for Askable by Gentic AI',
          },
          {
            uri: 'askable://openapi.json',
            name: 'Askable OpenAPI',
            mimeType: 'application/json',
            description: 'OpenAPI for Askable / Gentic Platform API',
          },
        ],
      }),
      { status: 200, headers: mcpDiscoveryHeaders() }
    );
  }

  if (method === 'ping') {
    return NextResponse.json(jsonRpcResult(id, {}), {
      status: 200,
      headers: mcpDiscoveryHeaders(),
    });
  }

  return NextResponse.json(jsonRpcError(id, -32601, `Method not found: ${method}`), {
    status: 200,
    headers: mcpDiscoveryHeaders(),
  });
}

export async function GET() {
  return NextResponse.json(
    {
      name: 'Askable by Gentic AI MCP',
      transport: 'streamable-http',
      protocolVersion: ASKABLE_MCP_PROTOCOL_VERSION,
      discovery: 'https://askable.gentic.in/.well-known/mcp',
      message: 'Send JSON-RPC initialize via POST to complete the MCP handshake.',
    },
    { status: 200, headers: mcpDiscoveryHeaders() }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: mcpDiscoveryHeaders() });
}
