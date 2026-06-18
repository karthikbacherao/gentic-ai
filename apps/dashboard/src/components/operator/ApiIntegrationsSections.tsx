'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Card,
  CardContent,
  Grid,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';
import { Api, Code, Security, Webhook } from '@mui/icons-material';
import { LineChart } from '@mui/x-charts/LineChart';
import { genticApiIntegrationsPage } from '@/cms/gentic-dashboard';
import type { IntegrationSyncStateRow } from '@/lib/gentic/integrations/sync-state-dto';

const QUICK_ACTION_ICONS = {
  webhook: Webhook,
  test: Api,
  security: Security,
  docs: Code,
} as const;

export function buildApiPerformanceData(syncStates: IntegrationSyncStateRow[]) {
  const points: Array<{ date: Date; totalCalls: number; successCalls: number; errorCalls: number }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const key = day.toISOString().slice(0, 10);
    const successCalls = syncStates.filter((row) => row.lastSuccessAt?.startsWith(key)).length;
    const errorCalls = syncStates.filter((row) => row.lastError && row.updatedAt.startsWith(key)).length;
    points.push({
      date: day,
      totalCalls: successCalls + errorCalls,
      successCalls,
      errorCalls,
    });
  }
  return points;
}

type ApiIntegrationsQuickActionsProps = {
  onTestConnection?: () => void;
};

export function ApiIntegrationsQuickActions({ onTestConnection }: ApiIntegrationsQuickActionsProps) {
  return (
    <Card sx={{ mt: 2 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
          {genticApiIntegrationsPage.quickActionsTitle}
        </Typography>
        <List disablePadding>
          {genticApiIntegrationsPage.quickActions.map((action) => {
            const Icon = QUICK_ACTION_ICONS[action.id as keyof typeof QUICK_ACTION_ICONS] ?? Api;
            const isTestAction = action.id === 'test';
            return (
              <ListItem key={action.id} disablePadding>
                <ListItemButton
                  component={isTestAction ? 'div' : Link}
                  href={isTestAction ? undefined : action.path}
                  onClick={isTestAction ? onTestConnection : undefined}
                  sx={{ borderRadius: 1 }}
                >
                  <ListItemIcon>
                    <Icon />
                  </ListItemIcon>
                  <ListItemText primary={action.label} secondary={action.secondary} />
                </ListItemButton>
              </ListItem>
            );
          })}
        </List>
      </CardContent>
    </Card>
  );
}

type ApiIntegrationsPerformanceChartProps = {
  syncStates: IntegrationSyncStateRow[];
};

export function ApiIntegrationsPerformanceChart({ syncStates }: ApiIntegrationsPerformanceChartProps) {
  const chartData = React.useMemo(() => buildApiPerformanceData(syncStates), [syncStates]);

  return (
    <Card sx={{ mt: 2 }}>
      <CardContent>
        <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
          {genticApiIntegrationsPage.performanceTitle}
        </Typography>
        <LineChart
          dataset={chartData}
          xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
          series={[
            { dataKey: 'totalCalls', label: 'Total calls', color: '#1976d2' },
            { dataKey: 'successCalls', label: 'Successful calls', color: '#2e7d32' },
            { dataKey: 'errorCalls', label: 'Error calls', color: '#d32f2f' },
          ]}
          height={300}
          margin={{ left: 48, right: 16, top: 16, bottom: 32 }}
        />
      </CardContent>
    </Card>
  );
}

export function ApiIntegrationsSecurityAlerts() {
  const { rateLimiting, webhookSecurity } = genticApiIntegrationsPage;

  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Alert severity="info">
          <AlertTitle>{rateLimiting.title}</AlertTitle>
          {rateLimiting.body}
          <Box sx={{ mt: 1 }}>
            <Button component={Link} href={rateLimiting.buttonPath} variant="outlined" size="small">
              {rateLimiting.buttonLabel}
            </Button>
          </Box>
        </Alert>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <Alert severity="success">
          <AlertTitle>{webhookSecurity.title}</AlertTitle>
          {webhookSecurity.body}
          <Box sx={{ mt: 1 }}>
            <Button component={Link} href={webhookSecurity.buttonPath} variant="outlined" size="small">
              {webhookSecurity.buttonLabel}
            </Button>
          </Box>
        </Alert>
      </Grid>
    </Grid>
  );
}
