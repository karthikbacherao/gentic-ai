'use client';

import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import {
  capabilityCompetencies,
  capabilityFormCopy,
  capabilityIkigaiFields,
  capabilitySelfScoreOptions,
  founderFitIds,
} from '@/cms/founder-fit';
import { LabeledRadioGroup } from '@/components/dashboard/form/LabeledRadioGroup';
import { LabeledTextField } from '@/components/dashboard/form/LabeledTextField';
import type {
  CompetencyId,
  Stage3CapabilityDraft,
} from '@/lib/founder-fit/artifacts/stage3-schema';

type Props = {
  value: Stage3CapabilityDraft;
  error?: string | null;
  onChange: (next: Stage3CapabilityDraft) => void;
};

export function CapabilityPassionForm({ value, error, onChange }: Props) {
  const ids = founderFitIds.section('capability');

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

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {capabilityFormCopy.selfEvalTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {capabilityFormCopy.selfEvalHelp}
      </Typography>

      <Stack spacing={2} sx={{ mb: 4 }}>
        {capabilityCompetencies.map((comp) => (
          <LabeledRadioGroup
            key={comp.id}
            id={ids.field(`self-${comp.id}`)}
            labelId={ids.fieldLabel(`self-${comp.id}`)}
            name={`self-${comp.id}`}
            label={comp.label}
            value={value.selfEvals[comp.id as CompetencyId]?.toString() || ''}
            options={capabilitySelfScoreOptions}
            onChange={(next) => setSelf(comp.id as CompetencyId, Number(next))}
            required
          />
        ))}
      </Stack>

      <Typography variant="h6" fontWeight={700} gutterBottom>
        {capabilityFormCopy.ikigaiTitle}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {capabilityFormCopy.ikigaiHelp}
      </Typography>

      <Stack spacing={2}>
        {capabilityIkigaiFields.map((field) => (
          <LabeledTextField
            key={field.id}
            id={ids.field(field.id)}
            name={field.id}
            label={field.label}
            helperText={field.help}
            value={value.ikigai[field.id as keyof Stage3CapabilityDraft['ikigai']] || ''}
            onChange={(next) =>
              setIkigai(field.id as keyof Stage3CapabilityDraft['ikigai'], next)
            }
            required
            multiline
            minRows={3}
          />
        ))}
      </Stack>
    </Box>
  );
}
