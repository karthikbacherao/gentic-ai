'use client';

import Link from 'next/link';
import { Alert, Box, Button, Stack } from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import SchedulesClient from '@/app/ai-agent/workflows/schedules-client';
import { genticWorkflowApiTriggersPage } from '@/cms/gentic-dashboard';

export default function OperatorApiTriggersPage() {
  return (
    <Box>
      <PageHeader
        title={genticWorkflowApiTriggersPage.title}
        subtitle={genticWorkflowApiTriggersPage.subtitle}
        actionButton={
          <Stack direction="row" spacing={1}>
            <Button component={Link} href="/workflows/schedules" variant="outlined">
              {genticWorkflowApiTriggersPage.schedulesLinkLabel}
            </Button>
            <Button component={Link} href="/workflows" variant="text">
              Workflows hub
            </Button>
          </Stack>
        }
      />
      <Alert severity="info" sx={{ mb: 3 }}>
        API and cron triggers are stored as durable schedules. Use Run now to start a workflow instance
        immediately, or manage recurring jobs from the schedules table below.
      </Alert>
      <SchedulesClient />
    </Box>
  );
}
