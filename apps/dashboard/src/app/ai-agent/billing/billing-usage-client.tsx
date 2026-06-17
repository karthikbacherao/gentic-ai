// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import { useBillingOps } from '@/lib/gentic/observability/use-observability-ops';

export default function BillingUsageClient() {
  const ops = useBillingOps();

  if (ops.authLoading || ops.loading) {
    return <Skeleton variant="rounded" height={200} />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: '900px' }}>
      <Typography variant="h4" gutterBottom>
        Usage
      </Typography>
      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Total cost
            </Typography>
            <Typography variant="h4">${ops.billing.totalCost.toFixed(2)}</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Total tokens
            </Typography>
            <Typography variant="h4">{ops.billing.totalTokens.toLocaleString()}</Typography>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}
