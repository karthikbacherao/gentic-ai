'use client';

import Typography from '@mui/material/Typography';
import { founderFitIds } from '@/cms/founder-fit';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import type { ArchetypeScoreResult } from '@/lib/founder-fit/scoring/archetype';

type Props = {
  score: ArchetypeScoreResult;
};

export function MindsetDiagnosis({ score }: Props) {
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
        body: `Secondary: ${score.secondaryLabel}. Continue to the detailed report to review biases and workspace guardrails before locking.`,
      }}
    >
      <Typography variant="body2" color="text.secondary">
        Next: review the full Mindset & Archetype report, acknowledge guardrails, then lock Stage 2.
      </Typography>
    </DiagnosisLayout>
  );
}
