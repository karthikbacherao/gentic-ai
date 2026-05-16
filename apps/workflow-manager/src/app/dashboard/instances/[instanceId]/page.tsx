import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Button from '@mui/material/Button';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@repo/database';
import { getWorkflowManagerDefaultTenantId } from '@/lib/env';

const TRANSITION_TAKE = 500;

type PageProps = { params: Promise<{ instanceId: string }> };

export const dynamic = 'force-dynamic';

function payloadPreview(payload: unknown): string {
  if (payload === null || payload === undefined) return '—';
  try {
    const s = JSON.stringify(payload);
    return s.length > 240 ? `${s.slice(0, 240)}…` : s;
  } catch {
    return String(payload);
  }
}

export default async function InstanceTimelinePage(props: PageProps) {
  const { instanceId } = await props.params;
  const tenantId = getWorkflowManagerDefaultTenantId();

  const instance = await prisma.askableWmInstance.findFirst({
    where: { id: instanceId, tenantId },
    include: {
      transitions: {
        orderBy: { seq: 'asc' },
        take: TRANSITION_TAKE,
      },
    },
  });

  if (!instance) notFound();

  return (
    <Box sx={{ p: 2, maxWidth: 1200 }}>
      <Button component={Link} href="/dashboard/instances" size="small" sx={{ mb: 1 }}>
        ← Instances
      </Button>
      <Typography variant="h5" gutterBottom>
        Instance timeline
      </Typography>
      <Typography variant="body2" color="text.secondary" paragraph>
        <strong>{instance.id}</strong> — {instance.status} — {instance.definitionKey}@{instance.definitionVersion}
        <br />
        Correlation <code>{instance.correlationId}</code>
        {instance.idempotencyKey ? (
          <>
            {' '}
            · Idempotency <code>{instance.idempotencyKey}</code>
          </>
        ) : null}
      </Typography>
      <Paper variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Summary
        </Typography>
        <Typography variant="body2" component="div">
          Current step: {instance.currentStepId ?? '—'}
          <br />
          Started: {instance.startedAt.toISOString()} · Updated: {instance.updatedAt.toISOString()}
        </Typography>
      </Paper>
      <Typography variant="subtitle1" gutterBottom>
        Transitions (up to {TRANSITION_TAKE}, ascending <code>seq</code>)
      </Typography>
      <Paper variant="outlined" sx={{ overflow: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Seq</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Step</TableCell>
              <TableCell>Shard</TableCell>
              <TableCell>Actor</TableCell>
              <TableCell>Time (UTC)</TableCell>
              <TableCell sx={{ minWidth: 280 }}>Payload</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {instance.transitions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  <Typography variant="body2" color="text.secondary">
                    No transitions yet.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              instance.transitions.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{t.seq}</TableCell>
                  <TableCell>{t.type}</TableCell>
                  <TableCell>{t.stepId ?? '—'}</TableCell>
                  <TableCell>{t.shardId ?? '—'}</TableCell>
                  <TableCell>
                    {t.actorType}
                    {t.actorId ? ` / ${t.actorId}` : ''}
                  </TableCell>
                  <TableCell>{t.createdAt.toISOString()}</TableCell>
                  <TableCell sx={{ fontFamily: 'monospace', fontSize: 12, whiteSpace: 'pre-wrap' }}>
                    {payloadPreview(t.payloadJson)}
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
