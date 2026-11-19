'use client';

import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { ReactNode, WheelEvent } from 'react';
import { QuestionHelpIcon } from './QuestionHelpIcon';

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
  /** Tooltip copy shown via a help icon beside the prompt (question presentation). */
  help?: string;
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
  help,
  presentation = 'floating',
}: Props) {
  const adornment = startAdornment ? (
    <InputAdornment position="start">{startAdornment}</InputAdornment>
  ) : undefined;
  /** Prevent mouse-wheel from accidentally changing number values while scrolling the page. */
  const numberWheelGuard =
    type === 'number'
      ? {
          onWheel: (event: WheelEvent<HTMLInputElement>) => {
            event.currentTarget.blur();
          },
        }
      : {};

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
            display: 'flex',
            alignItems: 'flex-start',
            width: '100%',
            fontWeight: 700,
            color: 'text.primary',
            mb: 1,
            lineHeight: 1.45,
          }}
        >
          <Box component="span" sx={{ flex: 1 }}>
            {label}
            {required ? (
              <Typography component="span" color="error.main" aria-hidden>
                {' '}
                *
              </Typography>
            ) : null}
          </Box>
          {help ? <QuestionHelpIcon help={help} /> : null}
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
            ...numberWheelGuard,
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
        ...numberWheelGuard,
      }}
    />
  );
}
