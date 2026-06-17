// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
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
import { useAuditOps } from '@/lib/gentic/observability/use-observability-ops';

export default function SecurityAuditClient() {
  const ops = useAuditOps();

  if (ops.authLoading || ops.loading) {
    return <Skeleton variant="rounded" height={320} />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: '1200px' }}>
      <Typography variant="h4" gutterBottom>
        Audit logs
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Federated feed from activity, integration audit, and scheduler logs.
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Time</TableCell>
              <TableCell>Source</TableCell>
              <TableCell>Event</TableCell>
              <TableCell>Detail</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ops.entries.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{new Date(row.timestamp).toLocaleString()}</TableCell>
                <TableCell>
                  <Chip label={row.source} size="small" />
                </TableCell>
                <TableCell>{row.title}</TableCell>
                <TableCell>{row.detail}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
