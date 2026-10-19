'use client';

import * as React from 'react';
import FormControl from '@mui/material/FormControl';
import IconButton from '@mui/material/IconButton';
import InputLabel from '@mui/material/InputLabel';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Tooltip from '@mui/material/Tooltip';
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import { COLOR_MODES, useAppearance, type ColorMode } from '@/theme';
import { starterColorSchemeOptions } from '@/cms/starter';

type ColorSchemeControlsProps = {
  variant?: 'icon' | 'select';
  size?: 'small' | 'medium';
  selectId?: string;
};

export default function ColorSchemeControls({
  variant = 'icon',
  size = 'small',
  selectId,
}: ColorSchemeControlsProps) {
  const { colorMode, setColorMode } = useAppearance();
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  if (variant === 'select') {
    return (
      <FormControl size={size} sx={{ minWidth: 140 }}>
        <InputLabel id="starter-color-scheme-label">{starterColorSchemeOptions.label}</InputLabel>
        <Select
          labelId="starter-color-scheme-label"
          id={selectId}
          value={colorMode}
          onChange={(event) => setColorMode(event.target.value as ColorMode)}
        >
          {COLOR_MODES.map((id) => (
            <MenuItem key={id} value={id}>
              {starterColorSchemeOptions.items.find((item) => item.id === id)?.label ?? id}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    );
  }

  const icon = colorMode === 'dark' ? <DarkModeOutlined /> : <LightModeOutlined />;

  return (
    <>
      <Tooltip title="Toggle dark theme">
        <IconButton
          onClick={(event) => setAnchorEl(event.currentTarget)}
          size="small"
          aria-label="Toggle dark theme"
          data-screenshot="toggle-mode"
        >
          {icon}
        </IconButton>
      </Tooltip>
      <Menu anchorEl={anchorEl} open={open} onClose={() => setAnchorEl(null)}>
        {COLOR_MODES.map((id) => (
          <MenuItem
            key={id}
            selected={colorMode === id}
            onClick={() => {
              setColorMode(id);
              setAnchorEl(null);
            }}
          >
            {starterColorSchemeOptions.items.find((item) => item.id === id)?.label ?? id}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
