'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { LabeledCheckboxGroup } from '@/components/dashboard/form/LabeledCheckboxGroup';
import { ideationIds } from '@/cms/ideation';
import { SHORTLIST_MAX, SHORTLIST_MIN } from '@/lib/ideation/artifacts/keys';
import type { ScoredIdea, TriageDraft } from '@/lib/ideation/artifacts/triage-schema';

type Props = {
  value: TriageDraft;
  locked: boolean;
  scoring: boolean;
  onChange: (next: TriageDraft) => void;
};

const VECTOR_LABELS: Array<{ key: keyof ScoredIdea['vectors']; label: string }> = [
  { key: 'painSeverity', label: 'Pain' },
  { key: 'frequency', label: 'Frequency' },
  { key: 'wtpAcv', label: 'WTP/ACV' },
  { key: 'founderFit', label: 'Fit' },
];

function TriageIdeaCard({
  row,
  fieldId,
}: {
  row: ScoredIdea;
  fieldId: string;
}) {
  const disqualified = row.status === 'disqualified';
  return (
    <Box
      id={fieldId}
      sx={{
        width: '100%',
        p: 2,
        border: '1px solid',
        borderColor: disqualified ? 'warning.light' : 'divider',
        borderRadius: 2,
        bgcolor: 'background.paper',
      }}
    >
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        justifyContent="space-between"
        alignItems={{ sm: 'flex-start' }}
        sx={{ mb: 1.5 }}
      >
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ wordBreak: 'break-word' }}>
            {row.title}
          </Typography>
          {disqualified && row.disqualifyReason ? (
            <Typography variant="caption" color="warning.main">
              Disqualified: {row.disqualifyReason}
            </Typography>
          ) : null}
        </Box>
        <Chip
          size="small"
          color={disqualified ? 'default' : 'primary'}
          label={`Composite ${row.composite.toFixed(1)}/10`}
          sx={{ flexShrink: 0 }}
        />
      </Stack>

      <LinearProgress
        variant="determinate"
        value={Math.min(100, (row.composite / 10) * 100)}
        sx={{ height: 8, borderRadius: 999, mb: 1.5 }}
        color={disqualified ? 'inherit' : 'primary'}
      />

      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {VECTOR_LABELS.map(({ key, label }) => (
          <Chip
            key={key}
            size="small"
            variant="outlined"
            label={`${label}: ${row.vectors[key]}/10`}
          />
        ))}
      </Box>

      {(row.insights || []).length ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1.5 }}>
          {row.insights.slice(0, 2).join(' · ')}
        </Typography>
      ) : null}
    </Box>
  );
}

export function TriageSection({ value, locked, scoring, onChange }: Props) {
  const ids = ideationIds.section('triage');
  const ranked = value.ranked || [];
  const eligible = ranked.filter((row) => row.status === 'shortlisted_eligible');

  return (
    <DiagnosisLayout
      id={ids.diagnosis}
      title="Quantitative triage"
      body="Four triage vectors (Pain, Frequency, WTP/ACV, Founder fit) roll into a composite. Weight calibration stays internal. Shortlist 1–3 candidates for hypothesis matrices."
    >
      {scoring ? (
        <Callout
          id={ids.field('scoring')}
          tone="info"
          title="Scoring backlog"
          body="Computing triage vectors from your locked problem backlog…"
        />
      ) : null}

      {!scoring && ranked.length ? (
        <Stack id={ids.field('composites')} spacing={1.5} sx={{ mb: 2 }}>
          <Typography variant="subtitle1" fontWeight={700}>
            Ranked problem cards
          </Typography>
          {ranked.map((row) => (
            <TriageIdeaCard
              key={row.ideaId}
              row={row}
              fieldId={ids.field(`score-${row.ideaId}`)}
            />
          ))}
        </Stack>
      ) : null}

      {!scoring && !ranked.length ? (
        <Callout
          id={ids.field('empty')}
          tone="warning"
          title="No scored ideas"
          body="Lock a discovery backlog with at least one idea, then re-open triage."
        />
      ) : null}

      {eligible.length ? (
        <Stack spacing={1.5} sx={{ mt: 2 }}>
          <LabeledCheckboxGroup
            id={ids.field('shortlist')}
            labelId={ids.fieldLabel('shortlist')}
            label="Shortlist candidates"
            values={value.shortlistedIdeaIds || []}
            options={eligible.map((row) => ({
              value: row.ideaId,
              label: `${row.title} · ${row.composite.toFixed(1)}`,
            }))}
            onChange={(next) => onChange({ ...value, shortlistedIdeaIds: next })}
            max={SHORTLIST_MAX}
            required
            error={
              !locked &&
              ((value.shortlistedIdeaIds || []).length < SHORTLIST_MIN ||
                (value.shortlistedIdeaIds || []).length > SHORTLIST_MAX)
                ? `Select ${SHORTLIST_MIN}–${SHORTLIST_MAX} ideas`
                : undefined
            }
          />
          {locked ? (
            <Typography variant="body2" color="success.main" fontWeight={600}>
              Shortlist is locked.
            </Typography>
          ) : null}
        </Stack>
      ) : null}
    </DiagnosisLayout>
  );
}
