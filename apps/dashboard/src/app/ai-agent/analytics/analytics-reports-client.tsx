// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Alert from '@mui/material/Alert';
import { useObservabilitySummary } from '@/lib/gentic/observability/use-observability-ops';

export default function AnalyticsReportsClient() {
  const ops = useObservabilitySummary();

  if (ops.authLoading || ops.loading) {
    return <Skeleton variant="rounded" height={280} />;
  }

  const rows = [
    { label: 'Agent activity (7 days)', value: ops.summary.activityLast7d },
    { label: 'Widget events (7 days)', value: ops.summary.widgetEventsLast7d },
    { label: 'Session starts (7 days)', value: ops.summary.sessionStartsLast7d },
    { label: 'Integration audits (7 days)', value: ops.summary.integrationAuditsLast7d },
    { label: 'PII redactions (all time)', value: ops.summary.totalRedactions },
    { label: 'Task billing cost (30 days)', value: `$${ops.summary.billingCostLast30d.toFixed(2)}` },
  ];

  return (
    <Box sx={{ width: '100%', maxWidth: '900px' }}>
      <Typography variant="h4" gutterBottom>
        Workspace report
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Cross-surface summary for your Gentic tenant.
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <Grid container spacing={2}>
        {rows.map((row) => (
          <Grid key={row.label} size={{ xs: 12, sm: 6 }}>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">
                {row.label}
              </Typography>
              <Typography variant="h5">{row.value}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
