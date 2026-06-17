// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import { useRouter } from 'next/navigation';
import { StatCard } from '@repo/ui/dashboard/ai-agent';
import { genticIntegrationsPage } from '@/cms/gentic-dashboard';
import { vendorLabel } from '@/lib/gentic/integrations/categories';
import { useIntegrationsOps } from '@/lib/gentic/integrations/use-integrations-ops';
import IntegrationsAdminPanel from './integrations-admin-panel';
import IntegrationSyncStatesPanel from './integration-sync-states-panel';

export default function IntegrationsHubClient() {
  const router = useRouter();
  const ops = useIntegrationsOps();
  const connected = ops.connections.length;
  const withProfile = ops.connections.filter((c) => c.hasProfile).length;

  const stats = [
    {
      title: 'Connections',
      value: String(connected),
      trend: 'neutral',
      trendValue: '—',
      interval: 'active',
      data: Array.from({ length: 7 }, () => connected),
    },
    {
      title: 'With profile',
      value: String(withProfile),
      trend: 'up',
      trendValue: '—',
      interval: 'configured',
      data: Array.from({ length: 7 }, () => withProfile),
    },
    {
      title: 'Vendors',
      value: String(new Set(ops.connections.map((c) => c.vendor)).size),
      trend: 'neutral',
      trendValue: '—',
      interval: 'unique',
      data: Array.from({ length: 7 }, () => connected),
    },
    {
      title: 'Phase 1 catalog',
      value: String(ops.vendors.length),
      trend: 'neutral',
      trendValue: '—',
      interval: 'supported',
      data: Array.from({ length: 7 }, () => ops.vendors.length),
    },
  ] as const;

  if (ops.authLoading || ops.loading) {
    return <Typography color="text.secondary">Loading integrations…</Typography>;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {genticIntegrationsPage.title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {genticIntegrationsPage.subtitle}
        </Typography>
      </Box>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid key={index} size={{ xs: 12, sm: 6, lg: 3 }}>
            <StatCard {...stat} data={[...stat.data]} />
          </Grid>
        ))}
      </Grid>

      <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" sx={{ mb: 3 }}>
        {[
          { label: 'CRM', path: '/integrations/crm' },
          { label: 'Marketing', path: '/integrations/marketing' },
          { label: 'Ticketing', path: '/integrations/ticketing' },
          { label: 'API', path: '/integrations/api' },
        ].map((item) => (
          <Button key={item.path} variant="outlined" size="small" onClick={() => router.push(item.path)}>
            {item.label}
          </Button>
        ))}
      </Stack>

      {ops.connections.length > 0 && (
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>
              Active connections
            </Typography>
            <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap">
              {ops.connections.map((c) => (
                <Chip
                  key={c.id}
                  label={`${c.displayName ?? vendorLabel(c.vendor)} (${c.vendor})`}
                  color={c.hasProfile ? 'success' : 'default'}
                  variant="outlined"
                  onClick={() => ops.setSelectedId(c.id)}
                />
              ))}
            </Stack>
          </CardContent>
        </Card>
      )}

      <IntegrationSyncStatesPanel
        syncStates={ops.syncStates}
        loading={ops.syncStatesLoading}
        selectedConnectionId={ops.selectedId}
      />

      <IntegrationsAdminPanel ops={ops} />
    </Box>
  );
}
