'use client';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { ScoreBars } from '@/components/dashboard/diagnosis/ScoreBars';
import { LabeledCheckboxGroup } from '@/components/dashboard/form/LabeledCheckboxGroup';
import { ideationIds } from '@/cms/ideation';
import { SHORTLIST_MAX, SHORTLIST_MIN } from '@/lib/ideation/artifacts/keys';
import type { TriageDraft } from '@/lib/ideation/artifacts/triage-schema';

type Props = {
  value: TriageDraft;
  locked: boolean;
  scoring: boolean;
  onChange: (next: TriageDraft) => void;
};

export function TriageSection({ value, locked, scoring, onChange }: Props) {
  const ids = ideationIds.section('triage');
  const eligible = (value.ranked || []).filter((row) => row.status === 'shortlisted_eligible');
  const bars = (value.ranked || []).map((row) => ({
    id: ids.field(`score-${row.ideaId}`),
    label: row.title,
    value: row.composite,
    max: 10,
    band: row.status === 'disqualified' ? 'gap' : 'core',
  }));

  return (
    <DiagnosisLayout
      id={ids.diagnosis}
      title="Quantitative triage"
      body="Composite ranks only — weight calibration stays internal. Shortlist 1–3 candidates for hypothesis matrices."
    >
      {scoring ? (
        <Callout
          id={ids.field('scoring')}
          tone="info"
          title="Scoring backlog"
          body="Computing triage vectors from your locked problem backlog…"
        />
      ) : null}

      {!scoring && bars.length ? (
        <ScoreBars id={ids.field('composites')} title="Composite scores" items={bars} />
      ) : null}

      {!scoring && !bars.length ? (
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
