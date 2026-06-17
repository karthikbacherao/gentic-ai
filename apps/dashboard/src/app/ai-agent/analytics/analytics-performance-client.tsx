// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableContainer from '@mui/material/TableContainer';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import { useActivityOps } from '@/lib/gentic/observability/use-observability-ops';

export default function AnalyticsPerformanceClient() {
  const ops = useActivityOps();

  if (ops.authLoading || ops.loading) {
    return <Skeleton variant="rounded" height={320} />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: '1200px' }}>
      <Typography variant="h4" gutterBottom>
        Performance
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Recent agent activity from AskbAgentActivityLog for your tenant.
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Time</TableCell>
              <TableCell>Agent</TableCell>
              <TableCell>Event</TableCell>
              <TableCell>Session</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ops.activity.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4}>
                  <Typography color="text.secondary">No activity logged yet.</Typography>
                </TableCell>
              </TableRow>
            ) : (
              ops.activity.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>{new Date(row.createdAt).toLocaleString()}</TableCell>
                  <TableCell>{row.agentId}</TableCell>
                  <TableCell>{row.eventType}</TableCell>
                  <TableCell>{row.sessionId ?? '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
