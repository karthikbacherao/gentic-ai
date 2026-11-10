'use client';

import TextField from '@mui/material/TextField';

type Props = {
  id: string;
  labelId?: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  error?: boolean;
  helperText?: string;
  describedBy?: string;
  multiline?: boolean;
  minRows?: number;
};

/** Shared labeled text field — always pairs label with control id. */
export function LabeledTextField({
  id,
  name,
  label,
  value,
  onChange,
  type = 'text',
  required,
  autoComplete,
  error,
  helperText,
  describedBy,
  multiline,
  minRows,
}: Props) {
  return (
    <TextField
      id={id}
      name={name}
      label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      type={type}
      required={required}
      autoComplete={autoComplete}
      error={error}
      helperText={helperText}
      fullWidth
      multiline={multiline}
      minRows={minRows}
      inputProps={{
        'aria-describedby': describedBy,
        'aria-invalid': error || undefined,
      }}
    />
  );
}
