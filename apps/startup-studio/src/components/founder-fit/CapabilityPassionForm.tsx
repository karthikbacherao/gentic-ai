'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  capabilityCompetencies,
  capabilityFormCopy,
  capabilityFormPages,
  capabilityIkigaiFields,
  capabilitySelfScoreOptions,
  founderFitIds,
  type CapabilityFormPageId,
} from '@/cms/founder-fit';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import type {
  CompetencyId,
  Stage3CapabilityDraft,
} from '@/lib/founder-fit/artifacts/stage3-schema';

type Props = {
  page: CapabilityFormPageId;
  value: Stage3CapabilityDraft;
  error?: string | null;
  onChange: (next: Stage3CapabilityDraft) => void;
};

function pageMeta(page: CapabilityFormPageId) {
  return capabilityFormPages.find((entry) => entry.id === page) ?? capabilityFormPages[0];
}

export function CapabilityPassionForm({ page, value, error, onChange }: Props) {
  const ids = founderFitIds.section('capability');
  const meta = pageMeta(page);

  function setSelf(id: CompetencyId, next: number) {
    onChange({
      ...value,
      selfEvals: { ...value.selfEvals, [id]: next },
    });
  }

  function setIkigai(field: keyof Stage3CapabilityDraft['ikigai'], next: string) {
    onChange({
      ...value,
      ikigai: { ...value.ikigai, [field]: next },
    });
  }

  return (
    <Box id={ids.form} component="form" noValidate>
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
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {meta.blurb}
      </Typography>

      {page === 'self_eval' ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {capabilityFormCopy.selfEvalHelp}
          </Typography>
          <Stack spacing={3}>
            {capabilityCompetencies.map((comp) => (
              <Box key={comp.id}>
                <Typography variant="overline" color="text.secondary">
                  {comp.label}
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Focus: {comp.focus}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                  Calibrated against your Stage 1 profile and {comp.frameworkBenchmark}.
                </Typography>
                <LabeledRadioGroup
                  id={ids.field(`self-${comp.id}`)}
                  labelId={ids.fieldLabel(`self-${comp.id}`)}
                  name={`self-${comp.id}`}
                  label={`Self-assessment for ${comp.label.replace(/^\d+\.\s*/, '')}`}
                  help={`${comp.focus} Calibrated against ${comp.frameworkBenchmark}.`}
                  value={value.selfEvals[comp.id as CompetencyId]?.toString() || ''}
                  options={capabilitySelfScoreOptions}
                  onChange={(next) => setSelf(comp.id as CompetencyId, Number(next))}
                  required
                />
              </Box>
            ))}
          </Stack>
        </>
      ) : null}

      {page === 'ikigai' ? (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {capabilityFormCopy.ikigaiHelp}
          </Typography>
          <Stack spacing={3}>
            {capabilityIkigaiFields.map((field) => (
              <LabeledTextField
                key={field.id}
                id={ids.field(field.id)}
                name={field.id}
                label={field.help}
                helperText={field.label}
                presentation="question"
                value={value.ikigai[field.id as keyof Stage3CapabilityDraft['ikigai']] || ''}
                onChange={(next) =>
                  setIkigai(field.id as keyof Stage3CapabilityDraft['ikigai'], next)
                }
                required
                multiline
                minRows={4}
              />
            ))}
          </Stack>
        </>
      ) : null}
    </Box>
  );
}
