'use client';

import * as React from 'react';
import { Box, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { PageHeader } from '@repo/ui/dashboard';
import { genticOverviewPage, genticTenantWorkspace } from '@/cms/gentic-dashboard';
import { useAuth } from '@/contexts/AuthContext';
import { useObservabilitySummary } from '@/lib/gentic/observability/use-observability-ops';

export default function OperatorOverviewClient() {
  const { user, getAuthHeaders } = useAuth();
  const { summary, loading } = useObservabilitySummary();
  const [agentCount, setAgentCount] = React.useState(0);

  React.useEffect(() => {
    const headers = getAuthHeaders();
    if (!headers.Authorization) return;
    void fetch('/api/gentic/admin/agents', { headers })
      .then((res) => res.json())
      .then((json) => setAgentCount((json.agents as unknown[])?.length ?? 0))
      .catch(() => setAgentCount(0));
  }, [getAuthHeaders]);

  return (
    <Box>
      <PageHeader title={genticOverviewPage.title} subtitle={genticOverviewPage.subtitle} />
      <Stack spacing={2} sx={{ maxWidth: 960 }}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" gutterBottom>
              {genticTenantWorkspace.label} workspace
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {genticTenantWorkspace.workspaceSubtitle}. Tenant:{' '}
              <strong>{user?.tenantId ?? genticTenantWorkspace.tenantId}</strong>
            </Typography>
          </CardContent>
        </Card>

        <Grid container spacing={2}>
          {[
            { label: 'Agents', value: loading ? '…' : String(agentCount) },
            { label: 'Activity (7d)', value: loading ? '…' : String(summary.activityLast7d) },
            { label: 'Widget events (7d)', value: loading ? '…' : String(summary.widgetEventsLast7d) },
            { label: 'Usage cost (30d)', value: loading ? '…' : `$${summary.billingCostLast30d.toFixed(2)}` },
          ].map((stat) => (
            <Grid key={stat.label} size={{ xs: 12, sm: 6, md: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="body2" color="text.secondary">
                    {stat.label}
                  </Typography>
                  <Typography variant="h5">{stat.value}</Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Stack>
    </Box>
  );
}
