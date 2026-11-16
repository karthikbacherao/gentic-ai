'use client';

import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import { BarChart } from '@mui/x-charts/BarChart';
import type { Stage63CopyDraft, Stage63DeployDraft } from '@/lib/pretotyping/artifacts/painted-door-schemas';
import type { FunnelArmAggregate } from '@/lib/pretotyping/painted-door/funnel';

type Props = {
  copy: Stage63CopyDraft;
  deploy: Stage63DeployDraft;
  funnelArms: FunnelArmAggregate[];
  phase6Locked?: boolean;
};

export function PaintedDoorReport({ copy, deploy, funnelArms, phase6Locked }: Props) {
  return (
    <Stack spacing={2.5}>
      <Stack direction="row" spacing={1} alignItems="center">
        <Typography variant="h6" fontWeight={800}>
          Painted Door outcome
        </Typography>
        {phase6Locked ? <Chip color="success" size="small" label="Phase 6 locked" /> : null}
      </Stack>
      {deploy.appUrl ? (
        <Typography variant="body2">
          Landing:{' '}
          <a href={deploy.appUrl} target="_blank" rel="noreferrer">
            {deploy.appUrl}
          </a>
        </Typography>
      ) : null}

      {funnelArms.length > 0 ? (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <BarChart
            height={260}
            series={[
              {
                data: funnelArms.map((a) => Math.round(a.signupRate * 1000) / 10),
                label: 'Signup %',
              },
              {
                data: funnelArms.map((a) => Math.round(a.crHigh * 1000) / 10),
                label: 'CR_High %',
              },
            ]}
            xAxis={[{ data: funnelArms.map((a) => a.expId), scaleType: 'band' }]}
          />
        </Paper>
      ) : null}

      <TableContainer component={Paper} variant="outlined">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>EXP</TableCell>
              <TableCell align="right">Visitors</TableCell>
              <TableCell align="right">Signup %</TableCell>
              <TableCell align="right">CR_High %</TableCell>
              <TableCell>Verdict</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {funnelArms.map((arm) => (
              <TableRow key={arm.expId}>
                <TableCell>{arm.expId}</TableCell>
                <TableCell align="right">{arm.visitors}</TableCell>
                <TableCell align="right">{(arm.signupRate * 100).toFixed(1)}</TableCell>
                <TableCell align="right">{(arm.crHigh * 100).toFixed(1)}</TableCell>
                <TableCell>
                  <Chip size="small" label={arm.verdict} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Typography variant="body2" color="text.secondary">
        Qualitative follow-ups: {copy.qualitativeFollowUps.length} (min 3)
        {copy.sampleGateBypass ? ' · sample gate bypass used' : ''}
      </Typography>
    </Stack>
  );
}
