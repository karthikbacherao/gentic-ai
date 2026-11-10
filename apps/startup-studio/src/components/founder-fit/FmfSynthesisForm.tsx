'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  fmfDomainOptions,
  fmfFormCopy,
  fmfFormPages,
  founderFitIds,
  type FmfFormPageId,
} from '@/cms/founder-fit';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import type { Stage4FmfDraft } from '@/lib/founder-fit/artifacts/stage4-schema';

type Props = {
  page: FmfFormPageId;
  value: Stage4FmfDraft;
  error?: string | null;
  onChange: (next: Stage4FmfDraft) => void;
};

function pageMeta(page: FmfFormPageId) {
  return fmfFormPages.find((entry) => entry.id === page) ?? fmfFormPages[0];
}

export function FmfSynthesisForm({ page, value, error, onChange }: Props) {
  const ids = founderFitIds.section('fmf');
  const meta = pageMeta(page);
  const prompts = fmfFormCopy.prompts;

  function setAnchor<K extends keyof Stage4FmfDraft['anchors']>(
    key: K,
    next: NonNullable<Stage4FmfDraft['anchors'][K]>,
  ) {
    onChange({
      ...value,
      anchors: {
        ...(value.anchors || {}),
        [key]: next,
      },
    });
  }

  return (
    <Box id={ids.form}>
      {error ? (
        <Alert id={ids.error} severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}

      <Typography variant="overline" color="text.secondary">
        {meta.label}
      </Typography>
      <Typography variant="h6" fontWeight={800} gutterBottom sx={{ mt: 0.5 }}>
        {meta.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
        {meta.blurb}
      </Typography>
      {page === 'industry' ? (
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3, fontStyle: 'italic' }}>
          {fmfFormCopy.intakeLeadIn}
        </Typography>
      ) : (
        <Box sx={{ mb: 2 }} />
      )}

      <Stack spacing={3}>
        {page === 'industry' ? (
          <LabeledRadioGroup
            id={ids.field('industry')}
            labelId={ids.fieldLabel('industry')}
            name="broadIndustry"
            label={prompts.broadIndustry}
            value={value.anchors.broadIndustry || ''}
            options={fmfDomainOptions.broadIndustry}
            onChange={(next) =>
              setAnchor(
                'broadIndustry',
                next as NonNullable<Stage4FmfDraft['anchors']['broadIndustry']>,
              )
            }
            required
          />
        ) : null}

        {page === 'buyer' ? (
          <LabeledRadioGroup
            id={ids.field('buyer')}
            labelId={ids.fieldLabel('buyer')}
            name="buyerClass"
            label={prompts.buyerClass}
            value={value.anchors.buyerClass || ''}
            options={fmfDomainOptions.buyerClass}
            onChange={(next) =>
              setAnchor('buyerClass', next as NonNullable<Stage4FmfDraft['anchors']['buyerClass']>)
            }
            required
          />
        ) : null}

        {page === 'value' ? (
          <LabeledRadioGroup
            id={ids.field('value-vector')}
            labelId={ids.fieldLabel('value-vector')}
            name="primaryValueVector"
            label={prompts.primaryValueVector}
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
        ) : null}
      </Stack>
    </Box>
  );
}
