'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { fmfDomainOptions, fmfFormCopy, founderFitIds } from '@/cms/founder-fit';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import type { Stage4FmfDraft } from '@/lib/founder-fit/artifacts/stage4-schema';

type Props = {
  value: Stage4FmfDraft;
  error?: string | null;
  onChange: (next: Stage4FmfDraft) => void;
};

export function FmfSynthesisForm({ value, error, onChange }: Props) {
  const ids = founderFitIds.section('fmf');

  function setAnchor<K extends keyof Stage4FmfDraft['anchors']>(
    key: K,
    next: NonNullable<Stage4FmfDraft['anchors'][K]>,
  ) {
    onChange({ ...value, anchors: { ...value.anchors, [key]: next } });
  }

  return (
    <Box id={ids.form} component="form" noValidate>
      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {fmfFormCopy.anchorsTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {fmfFormCopy.anchorsHelp}
      </Typography>

      <Stack spacing={2}>
        <LabeledRadioGroup
          id={ids.field('industry')}
          labelId={ids.fieldLabel('industry')}
          name="broadIndustry"
          label="Broad industry"
          value={value.anchors.broadIndustry || ''}
          options={fmfDomainOptions.broadIndustry}
          onChange={(next) =>
            setAnchor('broadIndustry', next as NonNullable<Stage4FmfDraft['anchors']['broadIndustry']>)
          }
          required
        />
        <LabeledRadioGroup
          id={ids.field('buyer')}
          labelId={ids.fieldLabel('buyer')}
          name="buyerClass"
          label="Buyer class"
          value={value.anchors.buyerClass || ''}
          options={fmfDomainOptions.buyerClass}
          onChange={(next) =>
            setAnchor('buyerClass', next as NonNullable<Stage4FmfDraft['anchors']['buyerClass']>)
          }
          required
        />
        <LabeledRadioGroup
          id={ids.field('value-vector')}
          labelId={ids.fieldLabel('value-vector')}
          name="primaryValueVector"
          label="Primary value vector"
          value={value.anchors.primaryValueVector || ''}
          options={fmfDomainOptions.primaryValueVector}
          onChange={(next) =>
            setAnchor(
              'primaryValueVector',
              next as NonNullable<Stage4FmfDraft['anchors']['primaryValueVector']>,
            )
          }
          required
        />
      </Stack>
    </Box>
  );
}
