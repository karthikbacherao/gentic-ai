import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Link from 'next/link';
import prisma from '@repo/database';
import { getWorkflowManagerDefaultTenantId } from '@/lib/env';

export const dynamic = 'force-dynamic';

export default async function InstancesDashboardPage() {
  const tenantId = getWorkflowManagerDefaultTenantId();
  const instances = await prisma.askableWmInstance.findMany({
    where: { tenantId },
    orderBy: { startedAt: 'desc' },
    take: 100,
    select: {
      id: true,
      status: true,
      definitionKey: true,
      definitionVersion: true,
      startedAt: true,
      updatedAt: true,
      correlationId: true,
      idempotencyKey: true,
      currentStepId: true,
    },
  });

  return (
    <Box sx={{ p: 2, maxWidth: 1100 }}>
      <Typography variant="h5" gutterBottom>
        Instances
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        Tenant <code>{tenantId}</code> (from <code>WORKFLOW_MANAGER_WM_TENANT_ID</code>). Latest 100 instances;
        open a row for append-only transition timeline (**W20**).
      </Typography>
      <Paper variant="outlined" sx={{ overflow: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Instance</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Definition</TableCell>
              <TableCell>Step</TableCell>
              <TableCell>Started</TableCell>
              <TableCell>Idempotency</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {instances.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <Typography variant="body2" color="text.secondary">
                    No instances for this tenant yet.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              instances.map((row) => (
                <TableRow key={row.id} hover>
                  <TableCell>
                    <Link href={`/dashboard/instances/${encodeURIComponent(row.id)}`}>{row.id}</Link>
                  </TableCell>
                  <TableCell>{row.status}</TableCell>
                  <TableCell>
                    {row.definitionKey}@{row.definitionVersion}
                  </TableCell>
                  <TableCell>{row.currentStepId ?? '—'}</TableCell>
                  <TableCell>{row.startedAt.toISOString()}</TableCell>
                  <TableCell sx={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {row.idempotencyKey ?? '—'}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}
