'use client';

import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import { launchOsColors } from '@/theme';

type Option = { value: string; label: string };

type Props = {
  id: string;
  labelId: string;
  name: string;
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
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

/** Studio-style radio question: bold prompt + bordered option rows. */
export function LabeledRadioGroup({
  id,
  labelId,
  name,
  label,
  value,
  options,
  onChange,
  error,
  required,
}: Props) {
  const errorId = `${id}-error`;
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
        {label}
        {required ? (
          <Typography component="span" color="error.main" aria-hidden>
            {' '}
            *
          </Typography>
        ) : null}
      </Typography>
      <RadioGroup
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
        sx={{ gap: 1, width: '100%' }}
      >
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <FormControlLabel
              key={option.value}
              value={option.value}
              control={
                <Radio
                  id={`${id}-${option.value}`}
                  sx={{
                    // Keep radio visually centered with the first text line.
                    p: 0.75,
                    ml: 0.25,
                    mr: 0.5,
                  }}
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
                  borderColor: selected ? 'primary.main' : 'grey.400',
                  bgcolor: selected ? launchOsColors.primarySoft : 'grey.50',
                },
              }}
            />
          );
        })}
      </RadioGroup>
      {error ? <FormHelperText id={errorId}>{error}</FormHelperText> : null}
    </FormControl>
  );
}
