'use client';

import Checkbox from '@mui/material/Checkbox';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import FormHelperText from '@mui/material/FormHelperText';
import FormLabel from '@mui/material/FormLabel';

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
    <FormControl id={id} component="fieldset" error={Boolean(error)} required={required} fullWidth>
      <FormLabel id={labelId} component="legend">
        {label} (select up to {max})
      </FormLabel>
      <FormGroup aria-labelledby={labelId} aria-describedby={error ? errorId : undefined}>
        {options.map((option) => (
          <FormControlLabel
            key={option.value}
            control={
              <Checkbox
                id={`${id}-${option.value}`}
                checked={values.includes(option.value)}
                onChange={() => toggle(option.value)}
                disabled={!values.includes(option.value) && values.length >= max}
              />
            }
            label={option.label}
          />
        ))}
      </FormGroup>
      {error ? <FormHelperText id={errorId}>{error}</FormHelperText> : null}
    </FormControl>
  );
}
