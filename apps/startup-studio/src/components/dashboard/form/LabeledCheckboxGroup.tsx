'use client';

import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import Typography from '@mui/material/Typography';
import { launchOsColors } from '@/theme';

type Option = { value: string; label: string };

type Props = {
  id: string;
  labelId: string;
  label: string;
  values: string[];
  options: readonly Option[];
  onChange: (values: string[]) => void;
  max?: number;
  error?: string;
  required?: boolean;
};

const questionLabelSx = {
  display: 'block',
  typography: 'body1',
  fontWeight: 700,
  color: 'text.primary',
  mb: 1,
  lineHeight: 1.45,
} as const;

/** Studio-style multi-select question: bold prompt + bordered option rows. */
export function LabeledCheckboxGroup({
  id,
  labelId,
  label,
  values,
  options,
  onChange,
  max = 2,
  error,
  required,
}: Props) {
  const errorId = `${id}-error`;

  function toggle(value: string) {
    if (values.includes(value)) {
      onChange(values.filter((v) => v !== value));
      return;
    }
    if (values.length >= max) return;
    onChange([...values, value]);
  }

  return (
    <FormControl
      id={id}
      component="fieldset"
      variant="standard"
      error={Boolean(error)}
      required={required}
      fullWidth
      sx={{ gap: 0 }}
    >
      <Typography id={labelId} component="div" sx={questionLabelSx}>
        {label}{' '}
        <Typography component="span" variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
          (select up to {max})
        </Typography>
        {required ? (
          <Typography component="span" color="error.main" aria-hidden>
            {' '}
            *
          </Typography>
        ) : null}
      </Typography>
      <FormGroup
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        sx={{ gap: 1, width: '100%' }}
      >
        {options.map((option) => {
          const selected = values.includes(option.value);
          const disabled = !selected && values.length >= max;
          return (
            <FormControlLabel
              key={option.value}
              control={
                <Checkbox
                  id={`${id}-${option.value}`}
                  checked={selected}
                  onChange={() => toggle(option.value)}
                  disabled={disabled}
                  sx={{ p: 0.75, ml: 0.25, mr: 0.5 }}
                />
              }
              label={
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: selected ? 600 : 500,
                    lineHeight: 1.5,
                    py: 0.25,
                    whiteSpace: 'normal',
                    wordBreak: 'break-word',
                    opacity: disabled ? 0.6 : 1,
                  }}
                >
                  {option.label}
                </Typography>
              }
              sx={{
                alignItems: 'flex-start',
                m: 0,
                width: '100%',
                py: 1.25,
                pl: 1,
                pr: 1.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: selected ? 'primary.main' : 'divider',
                bgcolor: selected ? launchOsColors.primarySoft : 'background.paper',
                '& .MuiFormControlLabel-label': {
                  width: '100%',
                  ml: 0,
                },
                '&:hover': {
                  borderColor: disabled ? 'divider' : selected ? 'primary.main' : 'grey.400',
                  bgcolor: disabled
                    ? 'background.paper'
                    : selected
                      ? launchOsColors.primarySoft
                      : 'grey.50',
                },
              }}
            />
          );
        })}
      </FormGroup>
      {error ? <FormHelperText id={errorId}>{error}</FormHelperText> : null}
    </FormControl>
  );
}
