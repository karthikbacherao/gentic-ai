'use client';
import * as React from 'react';
import Box from '@mui/material/Box';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import { useColorScheme } from '@mui/material/styles';

interface ThemeSelectorProps {
  themeId: string;
  setThemeId: (id: string) => void;
}

const themeOptions = [
  { id: 'base', label: 'Base' },
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'gradient', label: 'Gradient Modern' },
  { id: 'radix', label: 'Radix Black & White' },
  { id: 'material', label: 'Material 2' },
  { id: 'shadcn', label: 'Shadcn' },
];

export default function ThemeSelector({ themeId, setThemeId }: ThemeSelectorProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        justifyContent: 'flex-end',
        mt: 1,
        p: 1,
      }}
    >
      <FormControl>
        <InputLabel id="theme-select-label">Theme</InputLabel>
        <Select
          labelId="theme-select-label"
          id="theme-select"
          value={themeId}
          onChange={(event) => setThemeId(event.target.value as string)}
          label="Theme"
        >
          {themeOptions.map((option) => (
            <MenuItem key={option.id} value={option.id}>
              {option.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}
