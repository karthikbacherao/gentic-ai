'use client';

import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { QuestionnaireField } from '@/cms/hypothesis-questionnaires';

type Props = {
  fields: QuestionnaireField[];
  values: Record<string, string>;
  locked?: boolean;
  idPrefix?: string;
  onChange: (fieldId: string, value: string) => void;
};

export function QuestionnaireFields({
  fields,
  values,
  locked,
  idPrefix = 'q',
  onChange,
}: Props) {
  return (
    <Stack spacing={2.5}>
      {fields.map((field) => (
        <Stack key={field.id} spacing={0.75}>
          <Typography variant="subtitle2" fontWeight={700} id={`${idPrefix}-${field.id}-label`}>
            {field.label}
          </Typography>
          {field.helper ? (
            <Typography variant="body2" color="text.secondary">
              {field.helper}
            </Typography>
          ) : null}
          <TextField
            id={`${idPrefix}-${field.id}`}
            aria-labelledby={`${idPrefix}-${field.id}-label`}
            value={values[field.id] ?? ''}
            onChange={(e) => onChange(field.id, e.target.value)}
            disabled={locked}
            fullWidth
            multiline={field.multiline !== false && field.inputType !== 'number'}
            minRows={field.inputType === 'number' ? undefined : field.minRows ?? 3}
            type={field.inputType === 'number' ? 'number' : 'text'}
            InputProps={{
              sx: field.inputType === 'number' ? undefined : { alignItems: 'flex-start' },
            }}
          />
        </Stack>
      ))}
    </Stack>
  );
}
