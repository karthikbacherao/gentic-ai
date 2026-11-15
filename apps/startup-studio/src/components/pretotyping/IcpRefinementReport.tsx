'use client';

import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { Stage61Draft } from '@/lib/pretotyping/artifacts/icp-schemas';
import { FinalIcpComparisonTable, HypothesisTable } from './IcpRefinementSection';

export function IcpRefinementReport({ draft }: { draft: Stage61Draft }) {
  return (
    <Stack spacing={3}>
      <Alert severity="success">
        Final ICPs locked (K={draft.formatB.length}). Landing experiment section is unlocked.
      </Alert>
      <div>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          Format B — Final ICP candidates
        </Typography>
        <FinalIcpComparisonTable rows={draft.formatB} />
      </div>
      <div>
        <Typography variant="subtitle1" fontWeight={700} gutterBottom>
          Final ICP Hypotheses
        </Typography>
        <HypothesisTable rows={draft.hypotheses} />
      </div>
    </Stack>
  );
}
