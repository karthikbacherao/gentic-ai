'use client';

import * as React from 'react';
import Link from 'next/link';
import {
  Alert,
  Box,
  Button,
  Chip,
  Link as MuiLink,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { PageHeader } from '@repo/ui/dashboard';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { useWorkflowInstancesOps } from '@/lib/gentic/workflow/use-workflow-instances-ops';

export type OperatorWorkflowInstancesPageProps = {
  title: string;
  subtitle: string;
  emptyState: string;
  defaultStatus?: string;
  transitionTypes?: string[];
  hubHref?: string;
};

function formatWhen(value?: string | null): string {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
}

export default function OperatorWorkflowInstancesPage({
  title,
  subtitle,
  emptyState,
  defaultStatus,
  transitionTypes,
  hubHref = '/workflows',
}: OperatorWorkflowInstancesPageProps) {
  const ops = useWorkflowInstancesOps({ defaultStatus, transitionTypes });

  if (ops.authLoading || ops.loading) {
    return <AIAgentDashboardSkeleton />;
  }

  const detail = ops.selectedDetail;
  const transitions = detail?.transitions ?? [];

  return (
    <Box>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actionButton={
          <Button component={Link} href={hubHref} variant="outlined">
            Workflows hub
          </Button>
        }
      />

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center">
          <TextField
            select
            label="Status"
            size="small"
            value={ops.statusFilter}
            onChange={(e) => ops.setStatusFilter(e.target.value)}
            sx={{ minWidth: 200 }}
          >
            <MenuItem value="">All</MenuItem>
            <MenuItem value="RUNNING">Running</MenuItem>
            <MenuItem value="AWAITING_HUMAN">Awaiting human</MenuItem>
            <MenuItem value="PENDING">Pending</MenuItem>
            <MenuItem value="COMPLETED">Completed</MenuItem>
            <MenuItem value="FAILED">Failed</MenuItem>
            <MenuItem value="PAUSED">Paused</MenuItem>
          </TextField>
          <Chip label={`${ops.instances.length} instances`} size="small" />
          <Button onClick={() => void ops.refresh()}>Refresh</Button>
        </Stack>
      </Paper>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        <Paper variant="outlined" sx={{ flex: 1, overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Workflow</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Current step</TableCell>
                <TableCell>Updated</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ops.instances.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4}>
                    <Typography variant="body2" color="text.secondary">
                      {emptyState}
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                ops.instances.map((row) => (
                  <TableRow
                    key={row.id}
                    hover
                    selected={ops.selectedId === row.id}
                    onClick={() => ops.setSelectedId(row.id)}
                    sx={{ cursor: 'pointer' }}
                  >
                    <TableCell>
                      <Typography variant="body2" fontWeight={600}>
                        {row.definitionKey}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        v{row.definitionVersion}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip label={row.status} size="small" />
                    </TableCell>
                    <TableCell>{row.currentStepId ?? '—'}</TableCell>
                    <TableCell>{formatWhen(row.updatedAt)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Paper>

        <Paper variant="outlined" sx={{ flex: 1, p: 2, minWidth: 280 }}>
          <Typography variant="subtitle1" gutterBottom>
            Transition timeline
          </Typography>
          {ops.detailLoading ? (
            <Typography variant="body2" color="text.secondary">
              Loading timeline…
            </Typography>
          ) : !detail ? (
            <Typography variant="body2" color="text.secondary">
              Select an instance to view transitions.
            </Typography>
          ) : (
            <>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <Chip label={detail.status} size="small" />
                {detail.dashboardUrl ? (
                  <MuiLink
                    href={detail.dashboardUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    sx={{ display: 'inline-flex', alignItems: 'center', fontSize: '0.875rem' }}
                  >
                    Workflow Manager <OpenInNewIcon sx={{ fontSize: 14, ml: 0.5 }} />
                  </MuiLink>
                ) : null}
              </Stack>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Seq</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell>Step</TableCell>
                    <TableCell>When</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {transitions.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4}>
                        <Typography variant="body2" color="text.secondary">
                          No transitions recorded yet.
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    transitions.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>{t.seq}</TableCell>
                        <TableCell>{t.type}</TableCell>
                        <TableCell>{t.stepId ?? '—'}</TableCell>
                        <TableCell>{formatWhen(t.createdAt)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </>
          )}
        </Paper>
      </Stack>
    </Box>
  );
}
