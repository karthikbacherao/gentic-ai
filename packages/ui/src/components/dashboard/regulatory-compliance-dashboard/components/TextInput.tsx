// @ts-nocheck
"use client";

import * as React from 'react';
import { useTheme } from '@mui/material/styles';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import InputAdornment from '@mui/material/InputAdornment';
import { styled } from '@mui/material/styles';

export interface TextInputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'email' | 'password' | 'number' | 'tel' | 'url';
  required?: boolean;
  disabled?: boolean;
  error?: boolean;
  helperText?: string;
  startAdornment?: React.ReactNode;
  endAdornment?: React.ReactNode;
  multiline?: boolean;
  rows?: number;
  maxRows?: number;
  minRows?: number;
  size?: 'small' | 'medium';
  fullWidth?: boolean;
  sx?: any;
}

const StyledTextField = styled(TextField)(({ theme }) => ({
  ...(theme.sizing === 'compact' && {
    '& .MuiInputBase-root': {
      fontSize: '0.875rem',
    },
    '& .MuiInputLabel-root': {
      fontSize: '0.875rem',
    },
    '& .MuiFormHelperText-root': {
      fontSize: '0.75rem',
    },
  }),
  ...(theme.sizing === 'dense' && {
    '& .MuiInputBase-root': {
      fontSize: '0.9375rem',
    },
    '& .MuiInputLabel-root': {
      fontSize: '0.9375rem',
    },
    '& .MuiFormHelperText-root': {
      fontSize: '0.8125rem',
    },
  }),
}));

export default function TextInput({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  disabled = false,
  error = false,
  helperText,
  startAdornment,
  endAdornment,
  multiline = false,
  rows,
  maxRows,
  minRows,
  size = 'medium',
  fullWidth = true,
  sx,
}: TextInputProps) {
  const theme = useTheme();

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  return (
    <FormControl
      fullWidth={fullWidth}
      error={error}
      disabled={disabled}
      sx={sx}
    >
      <StyledTextField
        label={label}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        type={type}
        required={required}
        disabled={disabled}
        error={error}
        multiline={multiline}
        rows={rows}
        maxRows={maxRows}
        minRows={minRows}
        size={size}
        fullWidth={fullWidth}
        InputProps={{
          startAdornment: startAdornment ? (
            <InputAdornment position="start">
              {startAdornment}
            </InputAdornment>
          ) : undefined,
          endAdornment: endAdornment ? (
            <InputAdornment position="end">
              {endAdornment}
            </InputAdornment>
          ) : undefined,
        }}
        sx={{
          ...(theme.sizing === 'compact' && {
            '& .MuiInputBase-root': {
              fontSize: '0.875rem',
            },
            '& .MuiInputLabel-root': {
              fontSize: '0.875rem',
            },
            '& .MuiFormHelperText-root': {
              fontSize: '0.75rem',
            },
          }),
          ...(theme.sizing === 'dense' && {
            '& .MuiInputBase-root': {
              fontSize: '0.9375rem',
            },
            '& .MuiInputLabel-root': {
              fontSize: '0.9375rem',
            },
            '& .MuiFormHelperText-root': {
              fontSize: '0.8125rem',
            },
          }),
        }}
      />
      {helperText && (
        <FormHelperText
          sx={{
            fontSize: theme.sizing === 'compact' ? '0.75rem' : theme.sizing === 'dense' ? '0.8125rem' : '0.875rem',
          }}
        >
          {helperText}
        </FormHelperText>
      )}
    </FormControl>
  );
} 