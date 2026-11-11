'use client';

import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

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
  placeholder?: string;
  startAdornment?: ReactNode;
  /**
   * `question` — studio intake style: bold prompt above the control (questionnaire).
   * `floating` — default MUI floating label (login / compact fields).
   */
  presentation?: 'floating' | 'question';
};

/** Shared labeled text field — always pairs label with control id. */
export function LabeledTextField({
  id,
  labelId,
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
  placeholder,
  startAdornment,
  presentation = 'floating',
}: Props) {
  const adornment = startAdornment ? (
    <InputAdornment position="start">{startAdornment}</InputAdornment>
  ) : undefined;
  if (presentation === 'question') {
    const resolvedLabelId = labelId || `${id}-label`;
    return (
      <Box sx={{ width: '100%' }}>
        <Typography
          id={resolvedLabelId}
          component="label"
          htmlFor={id}
          variant="body1"
          sx={{
            display: 'block',
            width: '100%',
            fontWeight: 700,
            color: 'text.primary',
            mb: 1,
            lineHeight: 1.45,
          }}
        >
          {label}
          {required ? (
            <Typography component="span" color="error.main" aria-hidden>
              {' '}
              *
            </Typography>
          ) : null}
        </Typography>
        <TextField
          id={id}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          type={type}
          required={required}
          autoComplete={autoComplete}
          error={error}
          helperText={helperText}
          placeholder={placeholder}
          fullWidth
          multiline={multiline}
          minRows={minRows}
          InputProps={adornment ? { startAdornment: adornment } : undefined}
          inputProps={{
            'aria-labelledby': resolvedLabelId,
            'aria-describedby': describedBy,
            'aria-invalid': error || undefined,
          }}
        />
      </Box>
    );
  }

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
      placeholder={placeholder}
      fullWidth
      multiline={multiline}
      minRows={minRows}
      InputProps={adornment ? { startAdornment: adornment } : undefined}
      inputProps={{
        'aria-describedby': describedBy,
        'aria-invalid': error || undefined,
      }}
    />
  );
}
