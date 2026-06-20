'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import RefreshIcon from '@mui/icons-material/Refresh';
import { genticKnowledgeQueryTracesPanel } from '@/cms/gentic-dashboard';
import { useQueryTracesOps } from '@/lib/gentic/observability/use-query-traces-ops';
import { ListSkeleton } from '@/lib/ui/loading-states';

function formatWhen(value: string): string {
  return new Date(value).toLocaleString();
}

function truncate(text: string, max = 72): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…`;
}

export default function KnowledgeQueryTracesPanel() {
  const ops = useQueryTracesOps(25);

  if (ops.authLoading || ops.loading) {
    return (
      <Card sx={{ mt: 4 }}>
        <CardContent>
          <ListSkeleton itemCount={5} itemHeight={44} />
        </CardContent>
      </Card>
    );
  }

  if (!ops.hasAuth) {
    return null;
  }

  return (
    <Card sx={{ mt: 4 }}>
      <CardContent>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          spacing={1}
          sx={{ mb: 2 }}
        >
          <Box>
            <Typography variant="h6" gutterBottom>
              {genticKnowledgeQueryTracesPanel.title}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {genticKnowledgeQueryTracesPanel.subtitle}
            </Typography>
          </Box>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => void ops.refresh()}
          >
            Refresh
          </Button>
        </Stack>

        {ops.error ? (
          <Alert severity="error" sx={{ mb: 2 }}>
            {ops.error}
          </Alert>
        ) : null}

        {ops.traces.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            {genticKnowledgeQueryTracesPanel.emptyState}
          </Typography>
        ) : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Time</TableCell>
                  <TableCell>Query</TableCell>
                  <TableCell align="right">Results</TableCell>
                  <TableCell align="right">Latency</TableCell>
                  <TableCell>Flags</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ops.traces.map((row) => (
                  <TableRow key={row.id} hover>
                    <TableCell>{formatWhen(row.createdAt)}</TableCell>
                    <TableCell>
                      <Typography variant="body2">{truncate(row.queryText)}</Typography>
                      {row.knowledgeCollectionId ? (
                        <Typography variant="caption" color="text.secondary" display="block">
                          collection {row.knowledgeCollectionId}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell align="right">{row.resultCount}</TableCell>
                    <TableCell align="right">
                      {row.latencyMs != null ? `${row.latencyMs} ms` : '—'}
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} useFlexGap flexWrap="wrap">
                        {row.deniedRead ? (
                          <Chip label="denied" color="error" size="small" />
                        ) : null}
                        {row.degradedRead ? (
                          <Chip label="degraded" color="warning" size="small" />
                        ) : null}
                        {!row.deniedRead && !row.degradedRead ? (
                          <Chip label="ok" size="small" variant="outlined" />
                        ) : null}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>
    </Card>
  );
}
