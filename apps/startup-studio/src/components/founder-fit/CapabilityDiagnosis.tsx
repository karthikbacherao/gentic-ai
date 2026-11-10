'use client';

import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import {
  capabilityCompetencies,
  capabilityFormCopy,
  founderFitIds,
} from '@/cms/founder-fit';
import { ChipRow } from '@/components/dashboard/diagnosis/ChipRow';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import { PlaybookTable } from '@/components/dashboard/diagnosis/PlaybookTable';
import { ScoreBars } from '@/components/dashboard/diagnosis/ScoreBars';
import type { Stage3CapabilityComplete } from '@/lib/founder-fit/artifacts/stage3-schema';
import type { CompetencyScoreResult } from '@/lib/founder-fit/scoring/competency';

function labelFor(id: string) {
  return capabilityCompetencies.find((c) => c.id === id)?.label || id;
}

type Props = {
  draft: Stage3CapabilityComplete;
  score: CompetencyScoreResult;
  acknowledged: boolean;
  onAcknowledgeChange: (next: boolean) => void;
};

export function CapabilityDiagnosis({
  draft,
  score,
  acknowledged,
  onAcknowledgeChange,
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
        caption: 'Ikigai narratives below feed later passion-led search.',
      }}
      banner={{
        id: `${ids.diagnosis}-banner`,
        tone: score.classified.gaps.length ? 'warning' : 'success',
        title: score.classified.gaps.length
          ? `${score.classified.gaps.length} execution gap(s) need mitigation`
          : 'No execution gaps detected',
        body: 'Bands: Superpower ≥8.5 · Core 6.5–8.4 · Gap <6.5',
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

      <ChipRow
        id={`${ids.diagnosis}-superpowers`}
        title="Superpowers"
        chips={
          score.classified.superpowers.length
            ? score.classified.superpowers.map((id) => ({
                id: `${ids.diagnosis}-chip-sp-${id}`,
                label: labelFor(id),
                tone: 'success' as const,
              }))
            : [{ id: `${ids.diagnosis}-chip-sp-none`, label: 'None yet' }]
        }
      />
      <ChipRow
        id={`${ids.diagnosis}-core`}
        title="Core strengths"
        chips={
          score.classified.core.length
            ? score.classified.core.map((id) => ({
                id: `${ids.diagnosis}-chip-core-${id}`,
                label: labelFor(id),
                tone: 'primary' as const,
              }))
            : [{ id: `${ids.diagnosis}-chip-core-none`, label: 'None' }]
        }
      />
      <ChipRow
        id={`${ids.diagnosis}-gaps`}
        title="Execution gaps"
        chips={
          score.classified.gaps.length
            ? score.classified.gaps.map((id) => ({
                id: `${ids.diagnosis}-chip-gap-${id}`,
                label: labelFor(id),
                tone: 'warning' as const,
              }))
            : [{ id: `${ids.diagnosis}-chip-gap-none`, label: 'None' }]
        }
      />

      <PlaybookTable
        id={`${ids.diagnosis}-playbook`}
        title="Mitigation playbook"
        rows={score.playbook.map((row) => ({
          id: `${ids.diagnosis}-play-${row.gap}`,
          gap: labelFor(row.gap),
          channel: row.channel,
          action: row.action,
        }))}
      />

      <KeyValueList
        id={`${ids.diagnosis}-ikigai`}
        title="Ikigai synthesis"
        items={[
          {
            id: `${ids.diagnosis}-ikigai-zero-capital`,
            label: 'Zero-capital problem',
            value: draft.ikigai.zeroCapitalProblem,
          },
          {
            id: `${ids.diagnosis}-ikigai-resilience`,
            label: 'Zero-income resilience',
            value: draft.ikigai.zeroIncomeResilience,
          },
          {
            id: `${ids.diagnosis}-ikigai-effortless`,
            label: 'Effortless work',
            value: draft.ikigai.effortlessWork,
          },
        ]}
      />

      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Self ×0.3 + Resume ×0.4 + Framework ×0.3, then ×2 → verified 1–10.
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
