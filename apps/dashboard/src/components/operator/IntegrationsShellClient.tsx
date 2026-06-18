'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Alert,
  AlertTitle,
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Grid,
  LinearProgress,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import {
  Api,
  CheckCircle,
  Error as ErrorIcon,
  IntegrationInstructions,
  People,
  ReceiptLong,
  SettingsSuggest,
  Sync,
  TrendingUp,
  Warning,
} from '@mui/icons-material';
import { LineChart } from '@mui/x-charts/LineChart';
import { genticIntegrationsPage } from '@/cms/gentic-dashboard';
import {
  categoryLabel,
  filterConnectionsByCategory,
  type IntegrationCategory,
  vendorLabel,
  vendorsForCategory,
} from '@/lib/gentic/integrations/categories';
import type { ConnectionListItem } from '@/lib/gentic/integrations/connection-dto';
import type { IntegrationSyncStateRow } from '@/lib/gentic/integrations/sync-state-dto';
import { useIntegrationsOps } from '@/lib/gentic/integrations/use-integrations-ops';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import IntegrationsAdminPanel from '@/app/ai-agent/integrations/integrations-admin-panel';
import IntegrationSyncStatesPanel from '@/app/ai-agent/integrations/integration-sync-states-panel';
import {
  ApiIntegrationsPerformanceChart,
  ApiIntegrationsQuickActions,
  ApiIntegrationsSecurityAlerts,
} from '@/components/operator/ApiIntegrationsSections';

type IntegrationsShellClientProps = {
  category?: IntegrationCategory;
  defaultVendor?: string;
};

type TileStatus = 'connected' | 'disconnected' | 'error' | 'pending';

const CATEGORY_ICONS: Record<IntegrationCategory, React.ReactNode> = {
  crm: <People />,
  marketing: <SettingsSuggest />,
  ticketing: <ReceiptLong />,
  api: <Api />,
};

function connectionForVendor(vendor: string, connections: ConnectionListItem[]) {
  return connections.find((row) => row.vendor === vendor && row.status !== 'deleted') ?? null;
}

function tileStatus(
  vendor: string,
  connections: ConnectionListItem[],
  syncStates: IntegrationSyncStateRow[],
): TileStatus {
  const conn = connectionForVendor(vendor, connections);
  if (!conn) return 'disconnected';
  if (syncStates.some((row) => row.connectionId === conn.id && row.lastError)) return 'error';
  if (conn.hasProfile) return 'connected';
  return 'pending';
}

function statusChip(status: TileStatus) {
  switch (status) {
    case 'connected':
      return <Chip icon={<CheckCircle />} label="Connected" size="small" color="success" />;
    case 'error':
      return <Chip icon={<ErrorIcon />} label="Error" size="small" color="error" />;
    case 'pending':
      return <Chip icon={<Sync />} label="Needs profile" size="small" color="info" />;
    default:
      return <Chip icon={<Warning />} label="Not connected" size="small" color="default" variant="outlined" />;
  }
}

function buildSyncChartData(syncStates: IntegrationSyncStateRow[]) {
  const points: Array<{ date: Date; syncRuns: number; errors: number }> = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const key = day.toISOString().slice(0, 10);
    points.push({
      date: day,
      syncRuns: syncStates.filter((row) => row.lastSuccessAt?.startsWith(key)).length,
      errors: syncStates.filter((row) => row.lastError && row.updatedAt.startsWith(key)).length,
    });
  }
  return points;
}

function scopedConnections(
  connections: ConnectionListItem[],
  category?: IntegrationCategory,
) {
  if (!category) return connections;
  return filterConnectionsByCategory(connections, category);
}

export default function IntegrationsShellClient({
  category,
  defaultVendor,
}: IntegrationsShellClientProps) {
  const router = useRouter();
  const initialVendor = defaultVendor ?? (category ? vendorsForCategory(category)[0] : 'hubspot');
  const ops = useIntegrationsOps(initialVendor);
  const scoped = scopedConnections(ops.connections, category);
  const scopedIds = React.useMemo(() => new Set(scoped.map((row) => row.id)), [scoped]);
  const scopedSyncStates = React.useMemo(
    () => (category ? ops.syncStates.filter((row) => scopedIds.has(row.connectionId)) : ops.syncStates),
    [category, ops.syncStates, scopedIds],
  );
  const syncChartData = React.useMemo(() => buildSyncChartData(scopedSyncStates), [scopedSyncStates]);

  const errorCount = scoped.filter((row) =>
    ops.syncStates.some((s) => s.connectionId === row.id && s.lastError),
  ).length;

  const connectedCount = scoped.filter((row) => row.hasProfile).length;
  const vendorTotal = category
    ? vendorsForCategory(category).length
    : genticIntegrationsPage.categories.reduce(
        (sum, item) => sum + vendorsForCategory(item.id as IntegrationCategory).length,
        0,
      );

  const selectVendor = (vendor: string) => {
    ops.setNewVendor(vendor);
    const existing = connectionForVendor(vendor, ops.connections);
    ops.setSelectedId(existing?.id ?? null);
  };

  const scrollToAddForm = React.useCallback(() => {
    document.getElementById('integrations-add-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const isApiCategory = category === 'api';

  if (ops.authLoading || ops.loading) {
    return <AIAgentDashboardSkeleton />;
  }

  const pageTitle = category ? `${categoryLabel(category)} integrations` : genticIntegrationsPage.title;
  const pageSubtitle = category
    ? `Manage ${categoryLabel(category).toLowerCase()} vendor connections, keys, and integration profiles.`
    : genticIntegrationsPage.subtitle;
  const totalStatLabel = category ? 'Supported vendors' : genticIntegrationsPage.stats.total;
  const totalStatValue = category ? vendorTotal : scoped.length;

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            {pageTitle}
          </Typography>
          <Typography variant="body1" color="text.secondary">
            {pageSubtitle}
          </Typography>
        </Box>
        {category ? (
          <Button component={Link} href="/integrations" variant="text">
            All integrations
          </Button>
        ) : null}
      </Stack>

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {totalStatValue}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {totalStatLabel}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'primary.main' }}>
                  <IntegrationInstructions />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {connectedCount}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {genticIntegrationsPage.stats.connected}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'success.main' }}>
                  <CheckCircle />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {scopedSyncStates.length}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {genticIntegrationsPage.stats.syncOps}
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: 'info.main' }}>
                  <TrendingUp />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box>
                  <Typography variant="h4" gutterBottom>
                    {errorCount}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Needs attention
                  </Typography>
                </Box>
                <Avatar sx={{ bgcolor: errorCount > 0 ? 'error.main' : 'warning.main' }}>
                  <ErrorIcon />
                </Avatar>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                {category ? genticIntegrationsPage.vendorsTitle : genticIntegrationsPage.categoriesTitle}
              </Typography>
              <List disablePadding>
                {category
                  ? vendorsForCategory(category).map((vendor) => {
                      const status = tileStatus(vendor, ops.connections, ops.syncStates);
                      const connected = status === 'connected' || status === 'pending' || status === 'error';
                      return (
                        <ListItem key={vendor} disablePadding sx={{ mb: 1 }}>
                          <ListItemButton
                            selected={ops.newVendor === vendor}
                            onClick={() => selectVendor(vendor)}
                            sx={{ borderRadius: 1, border: 1, borderColor: 'divider' }}
                          >
                            <ListItemIcon sx={{ minWidth: 40 }}>
                              <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                                {CATEGORY_ICONS[category]}
                              </Avatar>
                            </ListItemIcon>
                            <ListItemText
                              primary={vendorLabel(vendor)}
                              secondary={vendor}
                              secondaryTypographyProps={{ component: 'span' }}
                            />
                            <Stack alignItems="flex-end" spacing={0.5}>
                              {statusChip(status)}
                              <LinearProgress
                                variant="determinate"
                                value={connected ? 100 : 0}
                                sx={{ width: 72 }}
                              />
                            </Stack>
                          </ListItemButton>
                        </ListItem>
                      );
                    })
                  : genticIntegrationsPage.categories.map((item) => {
                      const cat = item.id as IntegrationCategory;
                      const catConnections = filterConnectionsByCategory(ops.connections, cat);
                      const connected = catConnections.filter((row) => row.hasProfile).length;
                      const total = vendorsForCategory(cat).length;
                      return (
                        <ListItem key={item.id} disablePadding sx={{ mb: 1 }}>
                          <ListItemButton
                            component={Link}
                            href={item.path}
                            sx={{ borderRadius: 1, border: 1, borderColor: 'divider' }}
                          >
                            <ListItemIcon sx={{ minWidth: 40 }}>
                              <Box sx={{ color: item.color }}>{CATEGORY_ICONS[cat]}</Box>
                            </ListItemIcon>
                            <ListItemText
                              primary={item.name}
                              secondary={item.description}
                              secondaryTypographyProps={{ component: 'span' }}
                            />
                            <Stack alignItems="flex-end" spacing={0.5}>
                              <Typography variant="subtitle2">
                                {connected}/{total}
                              </Typography>
                              <LinearProgress
                                variant="determinate"
                                value={total > 0 ? (connected / total) * 100 : 0}
                                sx={{ width: 72 }}
                              />
                            </Stack>
                          </ListItemButton>
                        </ListItem>
                      );
                    })}
              </List>
              {!category ? (
                <Button variant="contained" fullWidth sx={{ mt: 2 }} onClick={() => router.push('/integrations/crm')}>
                  {genticIntegrationsPage.addIntegrationLabel}
                </Button>
              ) : null}
            </CardContent>
          </Card>

          <Card sx={{ mt: 2 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: 2 }}>
                {genticIntegrationsPage.syncChartTitle}
              </Typography>
              <LineChart
                dataset={syncChartData}
                xAxis={[{ dataKey: 'date', scaleType: 'time' }]}
                series={[
                  { dataKey: 'syncRuns', label: 'Successful syncs', color: '#1976d2' },
                  { dataKey: 'errors', label: 'Errors', color: '#d32f2f' },
                ]}
                height={220}
                margin={{ left: 48, right: 16, top: 16, bottom: 32 }}
              />
            </CardContent>
          </Card>

          {isApiCategory ? <ApiIntegrationsQuickActions onTestConnection={scrollToAddForm} /> : null}
        </Grid>

        <Grid size={{ xs: 12, lg: 8 }}>
          <Card sx={{ mb: 2 }} id="integrations-add-form">
            <CardContent>
              <IntegrationsAdminPanel
                ops={ops}
                showConnectionList={false}
                layout="formOnly"
                allowedVendors={category ? vendorsForCategory(category) : undefined}
              />
            </CardContent>
          </Card>

          {isApiCategory ? <ApiIntegrationsPerformanceChart syncStates={scopedSyncStates} /> : null}

          <Grid container spacing={2} sx={{ mt: 2 }}>
            {errorCount > 0 ? (
              <Grid size={{ xs: 12 }}>
                <Alert severity="error">
                  <AlertTitle>{genticIntegrationsPage.alerts.errorsTitle}</AlertTitle>
                  {genticIntegrationsPage.alerts.errorsBody.replace('{count}', String(errorCount))}
                </Alert>
              </Grid>
            ) : null}
            {isApiCategory ? (
              <Grid size={{ xs: 12 }}>
                <ApiIntegrationsSecurityAlerts />
              </Grid>
            ) : (
              <>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Alert severity="info">
                    <AlertTitle>{genticIntegrationsPage.alerts.securityTitle}</AlertTitle>
                    {genticIntegrationsPage.alerts.securityBody}
                  </Alert>
                </Grid>
                <Grid size={{ xs: 12, md: 6 }}>
                  <Alert severity="success">
                    <AlertTitle>{genticIntegrationsPage.alerts.syncTitle}</AlertTitle>
                    {genticIntegrationsPage.alerts.syncBody}
                  </Alert>
                </Grid>
              </>
            )}
          </Grid>
        </Grid>
      </Grid>

      <Box sx={{ mt: 3 }}>
        <IntegrationSyncStatesPanel
          syncStates={scopedSyncStates}
          loading={ops.syncStatesLoading}
          selectedConnectionId={ops.selectedId}
        />
      </Box>
    </Box>
  );
}
