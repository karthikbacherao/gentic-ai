'use client';

import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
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
  /** Phase 1 / boundary ACV floor for microcopy on Estimated ACV. */
  acvFloorUsd?: number;
  onChange: (next: HypothesesDraft) => void;
};

function formatAcvInput(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  return Number.parseInt(digits, 10).toLocaleString('en-US');
}

function parseAcvInput(raw: string): number | undefined {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return undefined;
  const value = Number.parseInt(digits, 10);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function HypothesesForm({ value, locked, acvFloorUsd, onChange }: Props) {
  const ids = ideationIds.section('hypotheses');
  const matrices = value.matrices || [];
  const acvHelper =
    acvFloorUsd != null
      ? `Min threshold: $${acvFloorUsd.toLocaleString('en-US')} based on Phase 1 boundary`
      : 'Enter estimated annual contract value in USD';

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
          Matrices are prefilled from your discovery drafts, questionnaire answers, and boundary.
          Edit any field before locking — including the falsification gate.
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
            value={
              matrix.estimatedAcvUsd != null
                ? matrix.estimatedAcvUsd.toLocaleString('en-US')
                : ''
            }
            onChange={(next) =>
              patchMatrix(index, {
                estimatedAcvUsd: parseAcvInput(formatAcvInput(next)),
              })
            }
            presentation="question"
            startAdornment="$"
            helperText={acvHelper}
            placeholder="10,000"
            required
          />
          <LabeledTextField
            id={ids.field(`${matrix.hypothesisId}-falsification`)}
            name={`${matrix.hypothesisId}-falsification`}
            label={ideationCopy.falsificationGateLabel}
            value={matrix.falsificationGate || ''}
            onChange={(next) => patchMatrix(index, { falsificationGate: next })}
            presentation="question"
            multiline
            minRows={2}
            helperText={ideationCopy.falsificationGateHint}
            placeholder={ideationCopy.falsificationGatePlaceholder}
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
      body="Hypothesis matrices are committed. Review the locked hypotheses, then proceed to Market Research."
      banner={{
        id: ids.field('unlock-banner'),
        tone: 'success',
        title: 'Market Research unlocked',
        body: validationUnlocked
          ? `Market Research is active. ${ideationCopy.interviewTargetLabel}: ${interviewTargetCount ?? '—'}.`
          : 'Market Research unlock is pending — refresh if the stage still appears locked.',
      }}
    >
      <Stack spacing={2} sx={{ mb: 2 }}>
        <Typography variant="subtitle1" fontWeight={700}>
          Locked hypotheses
        </Typography>
        {(value.matrices || []).map((matrix, index) => (
          <Box
            key={matrix.hypothesisId}
            id={ids.field(`summary-${matrix.hypothesisId}`)}
            sx={{
              p: 2,
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 2,
              bgcolor: 'background.paper',
            }}
          >
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              {index + 1}. {matrix.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              ICP: {matrix.targetIcp || '—'} · ACV:{' '}
              {matrix.estimatedAcvUsd != null
                ? `$${matrix.estimatedAcvUsd.toLocaleString('en-US')}`
                : '—'}
            </Typography>
            <Typography variant="body2" sx={{ mb: 1 }}>
              {matrix.uvp || matrix.quantifiedPain || '—'}
            </Typography>
            {matrix.falsificationGate ? (
              <Chip
                size="small"
                color="warning"
                variant="outlined"
                label={`Gate: ${matrix.falsificationGate}`}
                sx={{ maxWidth: '100%', height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal' } }}
              />
            ) : null}
          </Box>
        ))}
      </Stack>
      <Callout
        id={ids.field('tools')}
        tone="info"
        title="Unlocked tools"
        body={ideationCopy.unlockedToolsPlaceholder.join(' · ')}
      />
    </DiagnosisLayout>
  );
}
