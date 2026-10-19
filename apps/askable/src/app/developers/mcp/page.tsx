import React from 'react';
import type { Metadata } from 'next';
import { Stack, Typography } from '@mui/material';
import DeveloperPageShell, { DocCard, createDeveloperMetadata } from '@/components/developers/DeveloperPageShell';
import { AGENT_DISCOVERY_PATHS, ASKABLE_ORIGIN } from '@/lib/agentic/constants';

export const metadata: Metadata = createDeveloperMetadata(
  'Askable by Gentic AI MCP Server',
  'Askable by Gentic AI Model Context Protocol (MCP) discovery, Streamable HTTP endpoint, and npm package @askable-ui/mcp.',
  '/developers/mcp'
);

export default function DevelopersMcpPage() {
  return (
    <DeveloperPageShell
      title="Askable by Gentic AI MCP Server"
      description="Connect Claude, ChatGPT, Cursor, and other MCP clients to Askable by Gentic AI using well-known discovery and Streamable HTTP."
      pathName="/developers/mcp"
      heading="Askable by Gentic AI — MCP server"
    >
      <Stack spacing={2}>
        <Typography sx={{ color: '#334155' }}>
          Askable publishes a first-party MCP surface for product and developer discovery. Live handshake metadata is
          available at <code>{ASKABLE_ORIGIN}{AGENT_DISCOVERY_PATHS.wellKnownMcp}</code>. The Streamable HTTP transport
          endpoint is <code>{ASKABLE_ORIGIN}{AGENT_DISCOVERY_PATHS.mcpEndpoint}</code>. The npm package{' '}
          <code>@askable-ui/mcp</code> is published by the Askable / Gentic product org.
        </Typography>
        <DocCard
          title="Well-known MCP manifest"
          href={AGENT_DISCOVERY_PATHS.wellKnownMcp}
          body="SEP-1960-style discovery document listing Streamable HTTP endpoints and capabilities."
        />
        <DocCard
          title="MCP server card"
          href={AGENT_DISCOVERY_PATHS.wellKnownMcpServerCard}
          body="SEP-1649-style server card with protocolVersion, transport, and serverInfo for Askable by Gentic AI."
        />
        <DocCard
          title="Streamable HTTP endpoint"
          href={AGENT_DISCOVERY_PATHS.mcpEndpoint}
          body="POST JSON-RPC initialize / tools/list / tools/call for a live MCP handshake."
        />
      </Stack>
    </DeveloperPageShell>
  );
}
