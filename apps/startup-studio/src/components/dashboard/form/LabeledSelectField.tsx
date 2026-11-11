'use client';

import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';

type Option = { value: string; label: string };

type Props = {
  id: string;
  labelId?: string;
  name: string;
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  required?: boolean;
  error?: string;
  helperText?: string;
  placeholder?: string;
};

/** Studio-style select: bold prompt above a full-width dropdown. */
export function LabeledSelectField({
  id,
  labelId,
  name,
  label,
  value,
  options,
  onChange,
  required,
  error,
  helperText,
  placeholder = 'Select an option',
}: Props) {
  const resolvedLabelId = labelId || `${id}-label`;
  const helperId = error ? `${id}-error` : helperText ? `${id}-help` : undefined;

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
      <FormControl fullWidth error={Boolean(error)}>
        <Select
          id={id}
          name={name}
          value={value}
          displayEmpty
          onChange={(event) => onChange(String(event.target.value))}
          inputProps={{
            'aria-labelledby': resolvedLabelId,
            'aria-describedby': helperId,
            'aria-invalid': error ? true : undefined,
          }}
        >
          <MenuItem value="" disabled>
            <em>{placeholder}</em>
          </MenuItem>
          {options.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
        {error || helperText ? (
          <FormHelperText id={helperId}>{error || helperText}</FormHelperText>
        ) : null}
      </FormControl>
    </Box>
  );
}
