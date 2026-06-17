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
import { useBillingOps } from '@/lib/gentic/observability/use-observability-ops';

export default function BillingHistoryClient() {
  const ops = useBillingOps();

  if (ops.authLoading || ops.loading) {
    return <Skeleton variant="rounded" height={320} />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: '1200px' }}>
      <Typography variant="h4" gutterBottom>
        Billing history
      </Typography>
      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Start</TableCell>
              <TableCell>Model</TableCell>
              <TableCell>Tokens</TableCell>
              <TableCell>Cost</TableCell>
              <TableCell>Status</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ops.billing.rows.map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{new Date(row.startTime).toLocaleString()}</TableCell>
                <TableCell>{row.model}</TableCell>
                <TableCell>{row.tokenTotal}</TableCell>
                <TableCell>${row.cost.toFixed(4)}</TableCell>
                <TableCell>{row.status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
