// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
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
import { usePiiOps } from '@/lib/gentic/observability/use-observability-ops';

export default function SecurityPiiClient() {
  const ops = usePiiOps();

  if (ops.authLoading || ops.loading) {
    return <Skeleton variant="rounded" height={320} />;
  }

  return (
    <Box sx={{ width: '100%', maxWidth: '1200px' }}>
      <Typography variant="h4" gutterBottom>
        PII redaction
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        Ingest pipeline de-identification stats from AskbIngestTransform.
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Transforms
            </Typography>
            <Typography variant="h5">{ops.summary?.transformCount ?? 0}</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Redactions
            </Typography>
            <Typography variant="h5">{ops.summary?.totalRedactions ?? 0}</Typography>
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              Mappings
            </Typography>
            <Typography variant="h5">{ops.summary?.totalMappings ?? 0}</Typography>
          </Paper>
        </Grid>
      </Grid>

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Time</TableCell>
              <TableCell>Ingest job</TableCell>
              <TableCell>Redactions</TableCell>
              <TableCell>Mappings</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(ops.summary?.recent ?? []).map((row) => (
              <TableRow key={row.id} hover>
                <TableCell>{new Date(row.createdAt).toLocaleString()}</TableCell>
                <TableCell>{row.ingestJobId ?? '—'}</TableCell>
                <TableCell>{row.redactionCount}</TableCell>
                <TableCell>{row.mappingCount}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
}
