'use client';

import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormLabel from '@mui/material/FormLabel';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormHelperText from '@mui/material/FormHelperText';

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
    <FormControl id={id} component="fieldset" error={Boolean(error)} required={required} fullWidth>
      <FormLabel id={labelId} component="legend">
        {label}
      </FormLabel>
      <RadioGroup
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-labelledby={labelId}
        aria-describedby={error ? errorId : undefined}
      >
        {options.map((option) => (
          <FormControlLabel
            key={option.value}
            value={option.value}
            control={<Radio id={`${id}-${option.value}`} />}
            label={option.label}
          />
        ))}
      </RadioGroup>
      {error ? <FormHelperText id={errorId}>{error}</FormHelperText> : null}
    </FormControl>
  );
}
