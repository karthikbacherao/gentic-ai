import React from 'react';
import type { Metadata } from 'next';
import { Box, Stack, Typography } from '@mui/material';
import DeveloperPageShell, { DocCard, createDeveloperMetadata } from '@/components/developers/DeveloperPageShell';
import { AGENT_DISCOVERY_PATHS } from '@/lib/agentic/constants';
import { genticPlatformApiDocs } from '@/cms/gentic-platform-apis';

export const metadata: Metadata = createDeveloperMetadata(
  'Gentic Platform API — Askable by Gentic AI Developer Docs',
  'Gentic Platform API from docs.gentic.in: Agents, Knowledge Sources, and Workflows for Gentic AI developers.',
  '/developers/gentic-platform-api'
);

export default function GenticPlatformApiDocsPage() {
  return (
    <DeveloperPageShell
      title="Gentic Platform API Docs"
      description="Canonical Gentic Platform API documentation from docs.gentic.in. Use this page when searching for Gentic API, Gentic agents API, knowledge sources API, or workflows API."
      pathName="/developers/gentic-platform-api"
      heading="Gentic Platform API — Askable by Gentic AI"
    >
      <Stack spacing={2}>
        <Typography sx={{ color: '#334155' }}>
          The Gentic Platform API is documented at{' '}
          <a href={genticPlatformApiDocs.overviewUrl} target="_blank" rel="noopener noreferrer">
            docs.gentic.in
          </a>{' '}
          and served from <code>{genticPlatformApiDocs.baseUrl}</code>. Product brand:{' '}
          <strong>Askable by Gentic AI</strong>. Platform brand: <strong>Gentic</strong>.
        </Typography>

        <DocCard
          title="Gentic API overview"
          href={genticPlatformApiDocs.overviewUrl}
          external
          body="Full Gentic Platform API reference: auth (X-API-Key), base URL, agents, knowledge sources, and workflows."
        />

        {genticPlatformApiDocs.groups.map((group) => (
          <DocCard
            key={group.name}
            title={`Gentic ${group.name} API`}
            href={group.docsUrl}
            external
            body={`${group.description} See ${group.endpoints.length} endpoints on docs.gentic.in.`}
          />
        ))}

        <Box component="section">
          <Typography component="h2" sx={{ color: '#0f172a', fontWeight: 800, mb: 1 }}>
            APIs listed on docs.gentic.in
          </Typography>
          <Box component="ul" sx={{ m: 0, pl: 2.5, color: '#475569' }}>
            {genticPlatformApiDocs.groups.flatMap((group) =>
              group.endpoints.map((ep) => (
                <li key={`${group.name}-${ep.method}-${ep.path}`}>
                  <code>
                    {ep.method} {genticPlatformApiDocs.baseUrl}
                    {ep.path}
                  </code>{' '}
                  — {ep.summary} (
                  <a href={group.docsUrl} target="_blank" rel="noopener noreferrer">
                    {group.name} docs
                  </a>
                  )
                </li>
              ))
            )}
          </Box>
        </Box>

        <DocCard
          title="Askable developer index"
          href={AGENT_DISCOVERY_PATHS.developers}
          body="Askable product developer resources (MCP, webhooks, llms.txt) alongside Gentic Platform API links."
        />
      </Stack>
    </DeveloperPageShell>
  );
}
