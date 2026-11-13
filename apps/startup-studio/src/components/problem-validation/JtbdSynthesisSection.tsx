'use client';

import * as React from 'react';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { problemValidationCopy, problemValidationIds } from '@/cms/problem-validation';
import type { ExitGateCriterion } from '@/lib/problem-validation/artifacts/phase4-master-schema';
import type { SynthesisDraft } from '@/lib/problem-validation/artifacts/phase4-master-schema';
import { GeneratingProgress } from './GeneratingProgress';

type Props = {
  value: SynthesisDraft;
  locked: boolean;
  saving?: boolean;
  generating?: boolean;
  gatePreview?: ExitGateCriterion[];
  onChange: (next: SynthesisDraft) => void;
  onGenerate: () => void;
  onSave: () => void;
  onLock: () => void;
  onBack: () => void;
  onProceedHypothesis?: () => void;
};

export function JtbdSynthesisSection({
  value,
  locked,
  saving,
  generating,
  gatePreview,
  onChange,
  onGenerate,
  onSave,
  onLock,
  onBack,
  onProceedHypothesis,
}: Props) {
  const ids = problemValidationIds.section('synthesis');
  const busy = Boolean(saving || generating);

  return (
    <Box id={ids.form} component="section">
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {problemValidationCopy.synthesisHelp}
      </Typography>
      <GeneratingProgress
        id={ids.field('generating')}
        active={Boolean(generating)}
        label={problemValidationCopy.generatingLabel}
      />

      {!value.universalFrictionPoints.length ? (
        <Alert severity="info" sx={{ mb: 2 }}>
          {generating
            ? 'Generating JTBD draft from passed Validation Board interviews…'
            : 'Generate a JTBD draft from passed Validation Board interviews, then edit and lock Phase 4.'}
        </Alert>
      ) : null}

      {gatePreview?.length ? (
        <Stack spacing={0.5} sx={{ mb: 2 }}>
          {gatePreview.map((c) => (
            <Alert key={c.id} severity={c.passed ? 'success' : 'warning'} sx={{ py: 0.5 }}>
              {c.label}: {c.actual} (need {c.required})
            </Alert>
          ))}
        </Stack>
      ) : null}

      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Universal friction points (≥3)
      </Typography>
      <Stack spacing={1.5} sx={{ mb: 2 }}>
        {value.universalFrictionPoints.map((fric, index) => (
          <Box
            key={fric.id || index}
            sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1.5 }}
          >
            <TextField
              label="Title"
              size="small"
              fullWidth
              disabled={locked}
              value={fric.title}
              onChange={(e) => {
                const universalFrictionPoints = value.universalFrictionPoints.map((f, i) =>
                  i === index ? { ...f, title: e.target.value } : f,
                );
                onChange({ ...value, universalFrictionPoints });
              }}
              sx={{ mb: 1 }}
            />
            <TextField
              label="Detail"
              size="small"
              fullWidth
              multiline
              minRows={2}
              disabled={locked}
              value={fric.detail}
              onChange={(e) => {
                const universalFrictionPoints = value.universalFrictionPoints.map((f, i) =>
                  i === index ? { ...f, detail: e.target.value } : f,
                );
                onChange({ ...value, universalFrictionPoints });
              }}
              sx={{ mb: 1 }}
            />
            <TextField
              label="Switching trigger"
              size="small"
              fullWidth
              disabled={locked}
              value={fric.switchingTrigger}
              onChange={(e) => {
                const universalFrictionPoints = value.universalFrictionPoints.map((f, i) =>
                  i === index ? { ...f, switchingTrigger: e.target.value } : f,
                );
                onChange({ ...value, universalFrictionPoints });
              }}
            />
          </Box>
        ))}
      </Stack>

      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Four Forces
      </Typography>
      <Stack spacing={1} sx={{ mb: 2 }}>
        {(['push', 'pull', 'anxiety', 'habit'] as const).map((key) => (
          <TextField
            key={key}
            label={key}
            size="small"
            fullWidth
            disabled={locked}
            value={value.fourForces[key]}
            onChange={(e) =>
              onChange({
                ...value,
                fourForces: { ...value.fourForces, [key]: e.target.value },
              })
            }
          />
        ))}
      </Stack>

      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        Economic pain (optional founder-confirmed annual range)
      </Typography>
      <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
        <TextField
          label="Annual loss min $"
          size="small"
          type="number"
          disabled={locked}
          value={value.founderConfirmedAnnualLossUsd?.min ?? ''}
          onChange={(e) =>
            onChange({
              ...value,
              founderConfirmedAnnualLossUsd: {
                min: Number(e.target.value) || 0,
                max: value.founderConfirmedAnnualLossUsd?.max ?? 0,
              },
            })
          }
        />
        <TextField
          label="Annual loss max $"
          size="small"
          type="number"
          disabled={locked}
          value={value.founderConfirmedAnnualLossUsd?.max ?? ''}
          onChange={(e) =>
            onChange({
              ...value,
              founderConfirmedAnnualLossUsd: {
                min: value.founderConfirmedAnnualLossUsd?.min ?? 0,
                max: Number(e.target.value) || 0,
              },
            })
          }
        />
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {problemValidationCopy.artifactRecommendLabel}
      </Typography>

      <Stack direction="row" spacing={1.5} justifyContent="flex-end" flexWrap="wrap" useFlexGap>
        <Button id={ids.back} variant="outlined" onClick={onBack} disabled={busy}>
          Back
        </Button>
        {!locked ? (
          <>
            <Button
              id={ids.field('generate')}
              variant="outlined"
              disabled={busy}
              onClick={onGenerate}
            >
              {generating
                ? 'Generating…'
                : value.universalFrictionPoints.length
                  ? problemValidationCopy.synthesisRegenerateLabel
                  : problemValidationCopy.synthesisGenerateLabel}
            </Button>
            <Button
              id={ids.field('save')}
              variant="outlined"
              disabled={busy || !value.universalFrictionPoints.length}
              onClick={onSave}
            >
              {problemValidationCopy.saveDraftLabel}
            </Button>
            <Button
              id={ids.continue}
              variant="contained"
              disabled={busy || value.universalFrictionPoints.length < 3}
              onClick={onLock}
            >
              {problemValidationCopy.lockPhase4Label}
            </Button>
          </>
        ) : (
          <Button id={ids.continue} variant="contained" onClick={onProceedHypothesis}>
            {problemValidationCopy.proceedToHypothesis}
          </Button>
        )}
      </Stack>
    </Box>
  );
}
