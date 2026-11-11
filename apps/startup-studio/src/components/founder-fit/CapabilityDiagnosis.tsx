'use client';

import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import {
  capabilityCompetencies,
  capabilityFormCopy,
  founderFitIds,
} from '@/cms/founder-fit';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { ScoreBars } from '@/components/dashboard/diagnosis/ScoreBars';
import { CapabilityMitigationReport } from '@/components/founder-fit/CapabilityMitigationReport';
import type { Stage3CapabilityComplete } from '@/lib/founder-fit/artifacts/stage3-schema';
import type { CompetencyScoreResult } from '@/lib/founder-fit/scoring/competency';

function labelFor(id: string) {
  return capabilityCompetencies.find((c) => c.id === id)?.label.replace(/^\d+\.\s*/, '') || id;
}

type Props = {
  draft: Stage3CapabilityComplete;
  score: CompetencyScoreResult;
  acknowledged: boolean;
  onAcknowledgeChange: (next: boolean) => void;
  founderProfileLabel?: string;
  ventureScopeLabel?: string;
};

export function CapabilityDiagnosis({
  draft,
  score,
  acknowledged,
  onAcknowledgeChange,
  founderProfileLabel,
  ventureScopeLabel,
}: Props) {
  const ids = founderFitIds.section('capability');

  return (
    <DiagnosisLayout
      id={ids.diagnosis}
      title="Capability & Passion diagnosis"
      body={score.diagnosticSummary}
      visual={{
        id: `${ids.visual}-diagnosis`,
        type: 'ikigai',
        ariaLabel: 'Venture Ikigai reminder',
        caption: 'Ikigai narratives feed passion-led search in later stages.',
      }}
      banner={{
        id: `${ids.diagnosis}-banner`,
        tone: score.classified.gaps.length ? 'warning' : 'success',
        title: score.classified.gaps.length
          ? `${score.classified.gaps.length} execution gap(s) need mitigation`
          : 'No execution gaps detected',
        body: capabilityFormCopy.bandsHelp,
      }}
    >
      <ScoreBars
        id={`${ids.diagnosis}-bars`}
        title="Verified competency scores"
        items={score.rows.map((row) => ({
          id: `${ids.diagnosis}-bar-${row.id}`,
          label: labelFor(row.id),
          value: row.verified,
          max: 10,
          band: row.band,
        }))}
      />

      <CapabilityMitigationReport
        id={`${ids.diagnosis}-report`}
        draft={draft}
        score={score}
        founderProfileLabel={founderProfileLabel}
        ventureScopeLabel={ventureScopeLabel}
      />

      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Verified scores blend your self-assessment with Stage 1 profile signals and public competency
        frameworks.
      </Typography>

      <FormControlLabel
        sx={{ mt: 2 }}
        control={
          <Checkbox
            id={ids.field('acknowledge')}
            checked={acknowledged}
            onChange={(event) => onAcknowledgeChange(event.target.checked)}
          />
        }
        label={capabilityFormCopy.acknowledgeLabel}
      />
    </DiagnosisLayout>
  );
}
