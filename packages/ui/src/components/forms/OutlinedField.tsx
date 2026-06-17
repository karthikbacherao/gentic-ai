'use client';

import * as React from 'react';
import TextField, { type TextFieldProps } from '@mui/material/TextField';
import { outlinedFieldSx } from './outlinedFieldSx';

export type OutlinedFieldProps = TextFieldProps;

/**
 * Outlined TextField with label-notch styling for dense forms (login, settings, operator pages).
 */
export function OutlinedField({ sx, variant = 'outlined', InputLabelProps, ...props }: OutlinedFieldProps) {
  return (
    <TextField
      variant={variant}
      sx={[outlinedFieldSx, ...(Array.isArray(sx) ? sx : sx ? [sx] : [])]}
      InputLabelProps={{ shrink: true, ...InputLabelProps }}
      {...props}
    />
  );
}

export default OutlinedField;
