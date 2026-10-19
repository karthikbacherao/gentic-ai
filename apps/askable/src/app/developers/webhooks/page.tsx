import React from 'react';
import type { Metadata } from 'next';
import { Stack, Typography } from '@mui/material';
import DeveloperPageShell, { DocCard, createDeveloperMetadata } from '@/components/developers/DeveloperPageShell';

export const metadata: Metadata = createDeveloperMetadata(
  'Askable by Gentic AI Webhooks',
  'Webhook orientation for Askable by Gentic AI conversation and workflow outcomes.',
  '/developers/webhooks'
);

export default function DevelopersWebhooksPage() {
  return (
    <DeveloperPageShell
      title="Askable by Gentic AI Webhooks"
      description="Guidance for receiving Askable by Gentic AI integration events in your systems."
      pathName="/developers/webhooks"
      heading="Askable by Gentic AI — Webhooks"
    >
      <Stack spacing={2}>
        <Typography sx={{ color: '#334155' }}>
          Askable integrations can deliver conversation summaries, lead payloads, and workflow outcomes to customer
          endpoints. Event catalogs and signing secrets are enabled per tenant during platform provisioning or sales
          onboarding.
        </Typography>
        <DocCard
          title="Recommended next steps"
          body="Contact Askable to enable webhook destinations for your tenant, then verify signatures and replay protection before production traffic."
        />
        <DocCard
          title="Related platform APIs"
          href="/developers/api"
          body="Use platform agent, workflow, and memory APIs alongside webhooks for synchronous reads and asynchronous event delivery."
        />
      </Stack>
    </DeveloperPageShell>
  );
}
