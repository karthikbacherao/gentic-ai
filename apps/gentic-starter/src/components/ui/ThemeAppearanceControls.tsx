'use client';

import * as React from 'react';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import { starterThemeOptions, starterSizingOptions } from '@/cms/starter';
import { SIZING_IDS, STYLE_THEME_IDS, useAppearance, type Sizing, type StyleThemeId } from '@/theme';
import ColorSchemeControls from './ColorSchemeControls';

export default function ThemeAppearanceControls({
  size = 'small',
  themeSelectId,
  sizingSelectId,
  colorSchemeSelectId,
  showColorScheme = true,
}: {
  size?: 'small' | 'medium';
  themeSelectId?: string;
  sizingSelectId?: string;
  colorSchemeSelectId?: string;
  showColorScheme?: boolean;
}) {
  const { styleThemeId, sizing, setStyleThemeId, setSizing } = useAppearance();

  return (
    <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
      <FormControl size={size} sx={{ minWidth: 140 }}>
        <InputLabel id="starter-theme-label">{starterThemeOptions.label}</InputLabel>
        <Select
          labelId="starter-theme-label"
          id={themeSelectId}
          value={styleThemeId}
          onChange={(event) => setStyleThemeId(event.target.value as StyleThemeId)}
        >
          {STYLE_THEME_IDS.map((id) => (
            <MenuItem key={id} value={id}>
              {starterThemeOptions.items.find((item) => item.id === id)?.label ?? id}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      {showColorScheme ? (
        <ColorSchemeControls variant="select" size={size} selectId={colorSchemeSelectId} />
      ) : null}
      <FormControl size={size} sx={{ minWidth: 140 }}>
        <InputLabel id="starter-sizing-label">{starterSizingOptions.label}</InputLabel>
        <Select
          labelId="starter-sizing-label"
          id={sizingSelectId}
          value={sizing}
          onChange={(event) => setSizing(event.target.value as Sizing)}
        >
          {SIZING_IDS.map((id) => (
            <MenuItem key={id} value={id}>
              {starterSizingOptions.items.find((item) => item.id === id)?.label ?? id}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Stack>
  );
}
