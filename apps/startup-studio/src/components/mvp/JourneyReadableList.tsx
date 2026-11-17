'use client';

import Chip from '@mui/material/Chip';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import type { UserJourney } from '@/lib/mvp/artifacts/schemas';

type Props = {
  journeys: UserJourney[];
  title?: string;
};

export function JourneyReadableList({ journeys, title = 'User journeys' }: Props) {
  if (!journeys.length) {
    return (
      <Stack spacing={1}>
        <Typography variant="h6" fontWeight={700}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          No journeys yet.
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack spacing={2}>
      <Typography variant="h6" fontWeight={700}>
        {title}
      </Typography>
      {journeys.map((uj) => (
        <Stack
          key={uj.ujId}
          spacing={1.25}
          sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 2 }}
        >
          <Typography fontWeight={700}>
            {uj.ujId}
            {uj.persona ? ` · ${uj.persona}` : ''}
          </Typography>
          {uj.trigger ? (
            <Typography variant="body2">
              <strong>Trigger:</strong> {uj.trigger}
            </Typography>
          ) : null}
          {uj.ahaOutcome ? (
            <Typography variant="body2">
              <strong>Aha outcome:</strong> {uj.ahaOutcome}
            </Typography>
          ) : null}
          <TableContainer component={Paper} variant="outlined">
            <Table size="small" aria-label={`${uj.ujId} steps`}>
              <TableHead>
                <TableRow>
                  <TableCell width={56}>#</TableCell>
                  <TableCell>Step</TableCell>
                  <TableCell width={100}>Concierge</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {uj.steps.map((step, idx) => (
                  <TableRow key={step.stepId}>
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell>{step.label}</TableCell>
                    <TableCell>{step.conciergeHandoff ? 'Yes' : '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
          {(uj.featIds || []).length ? (
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
              {(uj.featIds || []).map((id) => (
                <Chip key={id} size="small" label={id} variant="outlined" />
              ))}
            </Stack>
          ) : (
            <Typography variant="caption" color="text.secondary">
              No features tagged on this journey.
            </Typography>
          )}
        </Stack>
      ))}
    </Stack>
  );
}
