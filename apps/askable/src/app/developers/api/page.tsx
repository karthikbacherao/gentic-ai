import React from 'react';
import type { Metadata } from 'next';
import { Box, Stack, Typography } from '@mui/material';
import DeveloperPageShell, { DocCard, createDeveloperMetadata } from '@/components/developers/DeveloperPageShell';
import { genticPlatformApiDocs } from '@/cms/gentic-platform-apis';

export const metadata: Metadata = createDeveloperMetadata(
  'Gentic Platform API Docs | Askable by Gentic AI',
  'Gentic Platform API reference from docs.gentic.in — Agents, Knowledge Sources, and Workflows at api.gentic.in/v1.',
  '/developers/api'
);

export default function DevelopersApiPage() {
  return (
    <DeveloperPageShell
      title="Gentic Platform API Docs"
      description="Public Gentic Platform APIs documented at docs.gentic.in. Base URL https://api.gentic.in/v1. Authenticate with the X-API-Key header."
      pathName="/developers/api"
      heading="Gentic Platform API"
    >
      <Stack spacing={2}>
        <Typography sx={{ color: '#334155' }}>
          Canonical reference:{' '}
          <a href={genticPlatformApiDocs.overviewUrl} target="_blank" rel="noopener noreferrer">
            docs.gentic.in/docs/api-reference/overview
          </a>
          . Base URL: <code>{genticPlatformApiDocs.baseUrl}</code>. Auth:{' '}
          <code>{genticPlatformApiDocs.authHeader}: &lt;api-key&gt;</code>.
        </Typography>

        <DocCard
          title="API overview"
          href={genticPlatformApiDocs.overviewUrl}
          external
          body="Authentication, base URL, response format, errors, rate limits, and SDK usage for the Gentic Platform API."
        />
        <DocCard
          title="Get started"
          href={genticPlatformApiDocs.quickStartUrl}
          external
          body="Quick start guide for building with Gentic agents, knowledge, and workflows."
        />

        {genticPlatformApiDocs.groups.map((group) => (
          <DocCard
            key={group.name}
            title={`${group.name} API`}
            href={group.docsUrl}
            external
            body={`${group.description} Endpoints: ${group.endpoints.map((ep) => `${ep.method} ${ep.path}`).join(' · ')}.`}
          />
        ))}

        <Box component="section" sx={{ pt: 1 }}>
          <Typography component="h2" sx={{ color: '#0f172a', fontWeight: 800, mb: 1.5 }}>
            Endpoint list
          </Typography>
          <Stack spacing={2}>
            {genticPlatformApiDocs.groups.map((group) => (
              <Box key={`list-${group.name}`}>
                <Typography component="h3" sx={{ color: '#0f172a', fontWeight: 750, mb: 0.75 }}>
                  <a href={group.docsUrl} target="_blank" rel="noopener noreferrer">
                    {group.name}
                  </a>
                </Typography>
                <Box component="ul" sx={{ m: 0, pl: 2.5, color: '#475569' }}>
                  {group.endpoints.map((ep) => (
                    <li key={`${ep.method}-${ep.path}`}>
                      <code>
                        {ep.method} {ep.path}
                      </code>{' '}
                      — {ep.summary}
                    </li>
                  ))}
                </Box>
              </Box>
            ))}
          </Stack>
        </Box>
      </Stack>
    </DeveloperPageShell>
  );
}
