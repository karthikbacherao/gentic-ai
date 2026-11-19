'use client';

import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import Typography from '@mui/material/Typography';
import { launchOsColors } from '@/theme';
import { QuestionHelpIcon } from './QuestionHelpIcon';
import { optionLabelTextSx, optionRowSx } from './optionRowSx';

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
  /** Tooltip copy shown via a help icon beside the prompt. */
  help?: string;
};

const questionLabelSx = {
  display: 'flex',
  alignItems: 'flex-start',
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
  help,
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
              disableTypography
              control={
                <Radio
                  id={`${id}-${option.value}`}
                  size="small"
                  disableRipple
                  centerRipple={false}
                />
              }
              label={
                <Typography
                  component="span"
                  sx={{
                    ...optionLabelTextSx,
                    fontWeight: selected ? 600 : 500,
                  }}
                >
                  {option.label}
                </Typography>
              }
              sx={{
                ...optionRowSx,
                borderColor: selected ? 'primary.main' : 'divider',
                bgcolor: selected ? launchOsColors.primarySoft : 'background.paper',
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
