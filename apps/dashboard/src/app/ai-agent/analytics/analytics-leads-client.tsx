// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableContainer from '@mui/material/TableContainer';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import { useWidgetAnalyticsOps } from '@/lib/gentic/observability/use-observability-ops';

export default function AnalyticsLeadsClient() {
  const ops = useWidgetAnalyticsOps();

  if (ops.authLoading || ops.loading) {
    return <Skeleton variant="rounded" height={320} />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: '1200px' }}>
      <Typography variant="h4" gutterBottom>
        Widget engagement
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Widget analytics events from AskbWidgetAnalyticsEvent (loads, sessions, errors).
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {ops.summary.map((row) => (
          <Grid key={row.eventType} size={{ xs: 12, sm: 6, md: 4 }}>
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="body2" color="text.secondary">
                {row.eventType}
              </Typography>
              <Typography variant="h5">{row.count}</Typography>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Time</TableCell>
              <TableCell>Event</TableCell>
              <TableCell>Widget</TableCell>
              <TableCell>Agent</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ops.events.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{new Date(row.timestamp).toLocaleString()}</TableCell>
                <TableCell>
                  <Chip label={row.eventType} size="small" />
                </TableCell>
                <TableCell>{row.widgetType}</TableCell>
                <TableCell>{row.askbAgentId ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
