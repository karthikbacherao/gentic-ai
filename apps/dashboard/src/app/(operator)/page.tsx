'use client';

import { Box, Card, CardContent, Stack, Typography } from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { genticOverviewPage, genticTenantWorkspace } from '@/cms/gentic-dashboard';
import { useAuth } from '@/contexts/AuthContext';

export default function OperatorOverviewPage() {
  const { user } = useAuth();

  return (
    <Box>
      <PageHeader title={genticOverviewPage.title} subtitle={genticOverviewPage.subtitle} />
      <Stack spacing={2} sx={{ maxWidth: 720 }}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {genticTenantWorkspace.label} workspace
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              {genticTenantWorkspace.workspaceSubtitle}. Tenant:{' '}
              <strong>{user?.tenantId ?? genticTenantWorkspace.tenantId}</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Operator console at app root. Next: wire admin APIs for agents, knowledge, and
              workflows.
            </Typography>
          </CardContent>
        </Card>
      </Stack>
    </Box>
  );
}
