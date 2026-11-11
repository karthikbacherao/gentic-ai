'use client';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Callout } from '@/components/dashboard/diagnosis/Callout';
import { DiagnosisLayout } from '@/components/dashboard/diagnosis/DiagnosisLayout';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import { ideationCopy, ideationIds } from '@/cms/ideation';
import type {
  HypothesesDraft,
  HypothesisMatrixDraft,
} from '@/lib/ideation/artifacts/phase2-master-schema';

type Props = {
  value: HypothesesDraft;
  locked: boolean;
  validationUnlocked?: boolean;
  interviewTargetCount?: number;
  onChange: (next: HypothesesDraft) => void;
};

export function HypothesesForm({ value, locked, onChange }: Props) {
  const ids = ideationIds.section('hypotheses');
  const matrices = value.matrices || [];

  function patchMatrix(index: number, patch: Partial<HypothesisMatrixDraft>) {
    const next = matrices.map((matrix, i) => (i === index ? { ...matrix, ...patch } : matrix));
    onChange({ ...value, matrices: next, activeIndex: index });
  }

  if (!matrices.length) {
    return (
      <Callout
        id={ids.field('empty')}
        tone="warning"
        title="No shortlisted ideas"
        body="Lock a triage shortlist first, then return to complete hypothesis matrices."
      />
    );
  }

  return (
    <Stack id={ids.form} spacing={3}>
      <Box>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Hypothesis matrices
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Complete a falsifiable problem/solution matrix for each shortlisted idea.
        </Typography>
      </Box>

      {matrices.map((matrix, index) => (
        <Stack
          key={matrix.hypothesisId}
          spacing={2}
          sx={{
            p: 2,
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
          }}
        >
          <Typography variant="subtitle1" fontWeight={700}>
            {index + 1}. {matrix.title}
          </Typography>
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-icp`)}
            name={`${matrix.hypothesisId}-icp`}
            label="Target ICP"
            value={matrix.targetIcp || ''}
            onChange={(next) => patchMatrix(index, { targetIcp: next })}
            presentation="question"
            required
          />
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-pain`)}
            name={`${matrix.hypothesisId}-pain`}
            label="Quantified pain"
            value={matrix.quantifiedPain || ''}
            onChange={(next) => patchMatrix(index, { quantifiedPain: next })}
            presentation="question"
            multiline
            minRows={2}
            required
          />
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-status-quo`)}
            name={`${matrix.hypothesisId}-status-quo`}
            label="Status quo"
            value={matrix.statusQuo || ''}
            onChange={(next) => patchMatrix(index, { statusQuo: next })}
            presentation="question"
            multiline
            minRows={2}
            required
          />
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-mechanism`)}
            name={`${matrix.hypothesisId}-mechanism`}
            label="Proposed mechanism"
            value={matrix.proposedMechanism || ''}
            onChange={(next) => patchMatrix(index, { proposedMechanism: next })}
            presentation="question"
            multiline
            minRows={2}
            required
          />
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-uvp`)}
            name={`${matrix.hypothesisId}-uvp`}
            label="UVP"
            value={matrix.uvp || ''}
            onChange={(next) => patchMatrix(index, { uvp: next })}
            presentation="question"
            multiline
            minRows={2}
            required
          />
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-acv`)}
            name={`${matrix.hypothesisId}-acv`}
            label="Estimated ACV (USD)"
            type="number"
            value={matrix.estimatedAcvUsd != null ? String(matrix.estimatedAcvUsd) : ''}
            onChange={(next) =>
              patchMatrix(index, {
                estimatedAcvUsd: next ? Number.parseFloat(next) : undefined,
              })
            }
            presentation="question"
            required
          />
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-pricing`)}
            name={`${matrix.hypothesisId}-pricing`}
            label="Pricing model notes (optional)"
            value={matrix.pricingModelNotes || ''}
            onChange={(next) => patchMatrix(index, { pricingModelNotes: next })}
            presentation="question"
            multiline
            minRows={2}
          />
        </Stack>
      ))}

      {locked ? (
        <Typography variant="body2" color="success.main" fontWeight={600}>
          Phase 2 hypotheses are locked.
        </Typography>
      ) : null}
    </Stack>
  );
}

export function HypothesesReport({
  value,
  interviewTargetCount,
  validationUnlocked,
}: Props) {
  const ids = ideationIds.section('hypotheses');
  return (
    <DiagnosisLayout
      id={ids.report}
      title="Phase 2 locked"
      body="Hypothesis matrices are committed. Validation workspace tools are unlocked."
      banner={{
        id: ids.field('unlock-banner'),
        tone: 'success',
        title: 'Validation unlocked',
        body: validationUnlocked
          ? `Problem Validation is active. ${ideationCopy.interviewTargetLabel}: ${interviewTargetCount ?? '—'}.`
          : 'Validation unlock is pending — refresh if the stage still appears locked.',
      }}
    >
      <Callout
        id={ids.field('tools')}
        tone="info"
        title="Unlocked tools"
        body={ideationCopy.unlockedToolsPlaceholder.join(' · ')}
      />
      <Typography variant="body2" color="text.secondary">
        Locked {value.matrices.length} hypothesis matrix
        {value.matrices.length === 1 ? '' : 'es'}.
      </Typography>
    </DiagnosisLayout>
  );
}
