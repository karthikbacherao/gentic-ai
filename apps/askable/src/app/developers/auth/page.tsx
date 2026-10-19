import React from 'react';
import type { Metadata } from 'next';
import { Stack, Typography } from '@mui/material';
import DeveloperPageShell, { DocCard, createDeveloperMetadata } from '@/components/developers/DeveloperPageShell';
import { AGENT_DISCOVERY_PATHS } from '@/lib/agentic/constants';
import { genticPlatformApiDocs } from '@/cms/gentic-platform-apis';

export const metadata: Metadata = createDeveloperMetadata(
  'Askable by Gentic AI Auth Docs',
  'Authentication for the Gentic Platform API (X-API-Key on api.gentic.in) and Askable developer surfaces.',
  '/developers/auth'
);

export default function DevelopersAuthPage() {
  return (
    <DeveloperPageShell
      title="Askable by Gentic AI Auth Docs"
      description="How to authenticate to the Gentic Platform API documented at docs.gentic.in."
      pathName="/developers/auth"
      heading="Gentic Platform API — Authentication"
    >
      <Stack spacing={2}>
        <Typography sx={{ color: '#334155' }}>
          Gentic Platform API requests require an API key in the <code>{genticPlatformApiDocs.authHeader}</code> header
          against <code>{genticPlatformApiDocs.baseUrl}</code>.
        </Typography>
        <DocCard
          title="Gentic API authentication"
          href={genticPlatformApiDocs.overviewUrl}
          external
          body={`Example: curl -H "${genticPlatformApiDocs.authHeader}: your-api-key" ${genticPlatformApiDocs.baseUrl}/agents`}
        />
        <DocCard
          title="Gentic Platform API docs"
          href={AGENT_DISCOVERY_PATHS.developersApi}
          body="Agents, Knowledge Sources, and Workflows endpoints listed from docs.gentic.in."
        />
        <DocCard
          title="API overview on docs.gentic.in"
          href={genticPlatformApiDocs.overviewUrl}
          external
          body="Full authentication, rate limits, response format, and error handling for the Gentic Platform API."
        />
      </Stack>
    </DeveloperPageShell>
  );
}
