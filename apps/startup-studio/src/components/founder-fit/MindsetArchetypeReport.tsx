'use client';

import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { founderFitIds, mindsetFormCopy } from '@/cms/founder-fit';
import { ChipRow } from '@/components/dashboard/diagnosis/ChipRow';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import type { ArchetypeScoreResult } from '@/lib/founder-fit/scoring/archetype';

type Props = {
  id?: string;
  score: ArchetypeScoreResult;
  acknowledged: boolean;
  onAcknowledgeChange: (next: boolean) => void;
};

const VECTOR_ORDER = [
  'tech_driven',
  'domain_driven',
  'gtm_driven',
  'trend_driven',
  'mission_driven',
] as const;

export function MindsetArchetypeReport({
  id,
  score,
  acknowledged,
  onAcknowledgeChange,
}: Props) {
  const ids = founderFitIds.section('mindset');
  const rootId = id || `${ids.diagnosis}-report`;

  return (
    <Paper id={rootId} variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="overline" color="text.secondary">
        Workspace memory report
      </Typography>
      <Typography variant="h5" fontWeight={800} gutterBottom sx={{ mt: 0.5 }}>
        {mindsetFormCopy.reportTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Primary <strong>{score.primaryLabel}</strong> · Secondary{' '}
        <strong>{score.secondaryLabel}</strong>
      </Typography>

      <KeyValueList
        id={`${rootId}-vectors`}
        title="Vector scores"
        items={VECTOR_ORDER.map((key) => ({
          id: `${rootId}-score-${key.replace('_driven', '')}`,
          label: key.replace('_driven', '').replace(/^\w/, (c) => c.toUpperCase()),
          value: `${Math.round(score.vectors[key] * 100)}%`,
        }))}
      />

      <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 2, mb: 1 }}>
        Identified cognitive biases
      </Typography>
      <Stack component="ul" spacing={0.5} sx={{ m: 0, pl: 2.5 }}>
        {score.biases.map((bias) => (
          <Typography key={bias} component="li" variant="body2">
            {bias}
          </Typography>
        ))}
      </Stack>

      <ChipRow
        id={`${rootId}-guardrails`}
        title="Workspace guardrails"
        chips={score.guardrails.map((g) => ({
          id: `${rootId}-chip-${g.id}`,
          label: g.id,
          tone: 'warning' as const,
        }))}
      />

      <FormControlLabel
        sx={{ mt: 2 }}
        control={
          <Checkbox
            id={ids.field('acknowledge')}
            checked={acknowledged}
            onChange={(event) => onAcknowledgeChange(event.target.checked)}
          />
        }
        label={mindsetFormCopy.acknowledgeLabel}
      />
    </Paper>
  );
}
