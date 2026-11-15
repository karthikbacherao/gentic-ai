'use client';

import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { Stage62Draft } from '@/lib/pretotyping/artifacts/landing-experiment-schema';
import { ExperimentPlaybookTable } from './LandingExperimentSection';

export function LandingExperimentReport({ draft }: { draft: Stage62Draft }) {
  return (
    <Stack spacing={2.5}>
      <Alert severity="success">
        Landing experiment playbook locked. Painted Door (page deploy + measurement) is next —
        MVP and IDE remain locked.
      </Alert>
      <Typography variant="subtitle1" fontWeight={700}>
        Experiment methodology
      </Typography>
      <ExperimentPlaybookTable draft={draft} />
    </Stack>
  );
}
