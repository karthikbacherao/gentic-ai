import React from 'react';
import type { Metadata } from 'next';
import { Stack } from '@mui/material';
import DeveloperPageShell, { DocCard, createDeveloperMetadata } from '@/components/developers/DeveloperPageShell';
import { AGENT_DISCOVERY_PATHS } from '@/lib/agentic/constants';
import { genticPlatformApiDocs } from '@/cms/gentic-platform-apis';

export const metadata: Metadata = createDeveloperMetadata(
  'Askable by Gentic AI Developer Resources',
  'Discover Askable by Gentic AI developer resources and the Gentic Platform API (docs.gentic.in): Agents, Knowledge Sources, Workflows, auth, webhooks, and MCP.',
  '/developers'
);

export default function DevelopersIndexPage() {
  return (
    <DeveloperPageShell
      title="Askable by Gentic AI Developer Resources"
      description="Gentic Platform APIs from docs.gentic.in, plus Askable developer surfaces for MCP, webhooks, and agent discovery. Search for Askable or Gentic developer resources using these canonical pages."
      pathName="/developers"
      heading="Askable by Gentic AI developer resources"
    >
      <Stack spacing={2}>
        <DocCard
          title="Gentic Platform API docs"
          href={AGENT_DISCOVERY_PATHS.developersGenticPlatformApi}
          body="Gentic Platform APIs from docs.gentic.in — Agents, Knowledge Sources, and Workflows at api.gentic.in/v1."
        />
        <DocCard
          title="Gentic Platform API reference"
          href={AGENT_DISCOVERY_PATHS.developersApi}
          body="Listed Gentic endpoints (agents, knowledge-sources, workflows) with links to docs.gentic.in."
        />
        <DocCard
          title="Gentic API overview (docs.gentic.in)"
          href={genticPlatformApiDocs.overviewUrl}
          external
          body="Canonical Gentic Platform API overview: authentication, base URL, and endpoint groups."
        />
        <DocCard
          title="Askable webhooks"
          href={AGENT_DISCOVERY_PATHS.developersWebhooks}
          body="Webhook orientation for conversation and workflow outcomes from Askable integrations."
        />
        <DocCard
          title="Askable MCP server"
          href={AGENT_DISCOVERY_PATHS.developersMcp}
          body="Model Context Protocol discovery and Streamable HTTP endpoint for Askable by Gentic AI."
        />
        <DocCard
          title="Askable auth & session notes"
          href={AGENT_DISCOVERY_PATHS.developersAuth}
          body="Askable product auth notes. For Gentic Platform API auth, use X-API-Key per docs.gentic.in."
        />
      </Stack>
    </DeveloperPageShell>
  );
}
