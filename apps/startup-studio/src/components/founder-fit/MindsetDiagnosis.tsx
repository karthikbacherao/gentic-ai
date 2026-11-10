'use client';

import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import Typography from '@mui/material/Typography';
import { founderFitIds, mindsetFormCopy } from '@/cms/founder-fit';
import { ChipRow } from '@/components/dashboard/diagnosis/ChipRow';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { KeyValueList } from '@/components/dashboard/diagnosis/KeyValueList';
import type { ArchetypeScoreResult } from '@/lib/founder-fit/scoring/archetype';

type Props = {
  score: ArchetypeScoreResult;
  acknowledged: boolean;
  onAcknowledgeChange: (next: boolean) => void;
};

export function MindsetDiagnosis({ score, acknowledged, onAcknowledgeChange }: Props) {
  const ids = founderFitIds.section('mindset');
  const vectorOrder = [
    'tech_driven',
    'domain_driven',
    'gtm_driven',
    'trend_driven',
    'mission_driven',
  ] as const;

  return (
    <DiagnosisLayout
      id={ids.diagnosis}
      title="Mindset & Archetype diagnosis"
      body={score.diagnosticSummary}
      visual={{
        id: `${ids.visual}-diagnosis`,
        type: 'radar_5',
        ariaLabel: 'Founder archetype radar',
        caption: `Primary: ${score.primaryLabel} · Secondary: ${score.secondaryLabel}`,
        values: vectorOrder.map((key) => score.vectors[key]),
      }}
      banner={{
        id: `${ids.diagnosis}-banner`,
        tone: 'info',
        title: `Primary archetype: ${score.primaryLabel}`,
        body: `Secondary: ${score.secondaryLabel}. Review biases and attached workspace guardrails before locking.`,
      }}
    >
      <KeyValueList
        id={`${ids.diagnosis}-vectors`}
        title="Vector scores"
        items={vectorOrder.map((key) => ({
          id: `${ids.diagnosis}-score-${key.replace('_driven', '')}`,
          label: key.replace('_driven', '').replace(/^\w/, (c) => c.toUpperCase()),
          value: `${Math.round(score.vectors[key] * 100)}%`,
        }))}
      />

      <Typography variant="subtitle1" fontWeight={700} sx={{ mt: 2, mb: 1 }}>
        Identified cognitive biases
      </Typography>
      <ul>
        {score.biases.map((bias) => (
          <li key={bias}>
            <Typography variant="body2">{bias}</Typography>
          </li>
        ))}
      </ul>

      <ChipRow
        id={`${ids.diagnosis}-guardrails`}
        title="Workspace guardrails"
        chips={score.guardrails.map((g) => ({
          id: `${ids.diagnosis}-chip-${g.id}`,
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
    </DiagnosisLayout>
  );
}
