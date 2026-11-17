'use client';

import Button from '@mui/material/Button';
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
import {
  isFeatureShortlisted,
  toggleFeatureShortlist,
  type FeatureCandidate,
} from '@/lib/mvp/artifacts/schemas';

type Props = {
  features: FeatureCandidate[];
  locked?: boolean;
  onChange?: (features: FeatureCandidate[]) => void;
};

/**
 * Candidates-phase guide table: ID + name + one shortlist action per row.
 * Pri/Sev/days live in Refine — not here.
 */
export function FeatureGuideTable({ features, locked, onChange }: Props) {
  const canAct = Boolean(onChange) && !locked;

  if (!features.length) {
    return (
      <Typography variant="body2" color="text.secondary">
        No feature candidates yet — Prefill with AI first, then shortlist what belongs on journeys.
      </Typography>
    );
  }

  return (
    <Stack spacing={1}>
      <TableContainer component={Paper} variant="outlined">
        <Table size="small" aria-label="Feature shortlist guide" sx={{ minWidth: 420 }}>
          <TableHead>
            <TableRow>
              <TableCell width={88}>ID</TableCell>
              <TableCell>Name</TableCell>
              <TableCell width={140} align="right">
                Action
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {features.map((f) => {
              const shortlisted = isFeatureShortlisted(f);
              return (
                <TableRow key={f.featId} selected={shortlisted}>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {f.featId}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                      <Typography variant="body2">{f.name || '—'}</Typography>
                      {shortlisted ? (
                        <Chip size="small" color="success" variant="outlined" label="Shortlisted" />
                      ) : (
                        <Chip size="small" variant="outlined" label="Dropped" />
                      )}
                    </Stack>
                    {f.valueSummary ? (
                      <Typography variant="caption" color="text.secondary" display="block">
                        {f.valueSummary}
                      </Typography>
                    ) : null}
                  </TableCell>
                  <TableCell align="right">
                    {canAct ? (
                      <Button
                        size="small"
                        variant={shortlisted ? 'outlined' : 'contained'}
                        onClick={() =>
                          onChange?.(
                            features.map((row) =>
                              row.featId === f.featId ? toggleFeatureShortlist(row) : row,
                            ),
                          )
                        }
                      >
                        {shortlisted ? 'Drop' : 'Shortlist'}
                      </Button>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        {shortlisted ? 'Shortlisted' : 'Dropped'}
                      </Typography>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
      <Typography variant="caption" color="text.secondary">
        {features.filter(isFeatureShortlisted).length} shortlisted ·{' '}
        {features.filter((f) => !isFeatureShortlisted(f)).length} dropped
      </Typography>
    </Stack>
  );
}
