// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Skeleton from '@mui/material/Skeleton';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Slider from '@mui/material/Slider';
import { genticGeneralSettingsPage, genticDefaultModelOptions } from '@/cms/gentic-dashboard';
import {
  GENTIC_SIZING_OPTIONS,
  GENTIC_UI_THEME_IDS,
} from '@/lib/gentic/settings/types';
import { useSettingsOps } from '@/lib/gentic/settings/use-settings-ops';

export default function SettingsGeneralClient() {
  const ops = useSettingsOps();

  if (ops.authLoading || ops.loading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="text" width={280} height={40} />
        <Skeleton variant="rounded" width={260} height={40} />
        <Skeleton variant="rounded" width="100%" height={120} />
      </Stack>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '900px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticGeneralSettingsPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticGeneralSettingsPage.subtitle}
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}

      <Stack spacing={3}>
        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Dashboard appearance
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Controls the operator shell theme, density, and colors. Changes apply after save.
          </Typography>
          <Stack spacing={2}>
            <TextField
              select
              label="Dashboard theme"
              value={ops.settings.uiThemeId}
              onChange={(e) => ops.updateField('uiThemeId', e.target.value)}
              sx={{ minWidth: 280 }}
            >
              {GENTIC_UI_THEME_IDS.map((id) => (
                <MenuItem key={id} value={id}>
                  {id.charAt(0).toUpperCase() + id.slice(1)}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              select
              label="Color mode"
              value={ops.settings.colorMode}
              onChange={(e) =>
                ops.updateField('colorMode', e.target.value as 'light' | 'dark' | 'system')
              }
              sx={{ minWidth: 280 }}
            >
              <MenuItem value="system">System</MenuItem>
              <MenuItem value="light">Light</MenuItem>
              <MenuItem value="dark">Dark</MenuItem>
            </TextField>
            <TextField
              select
              label="Sizing"
              value={ops.settings.sizing}
              onChange={(e) => ops.updateField('sizing', e.target.value)}
              sx={{ minWidth: 280 }}
            >
              {GENTIC_SIZING_OPTIONS.map((size) => (
                <MenuItem key={size} value={size}>
                  {size.charAt(0).toUpperCase() + size.slice(1)}
                </MenuItem>
              ))}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                  Primary color
                </Typography>
                <input
                  type="color"
                  value={ops.settings.primaryColor}
                  onChange={(e) => ops.updateField('primaryColor', e.target.value)}
                  aria-label="Primary color"
                />
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5 }}>
                  Secondary color
                </Typography>
                <input
                  type="color"
                  value={ops.settings.secondaryColor}
                  onChange={(e) => ops.updateField('secondaryColor', e.target.value)}
                  aria-label="Secondary color"
                />
              </Box>
            </Stack>
            <Box sx={{ maxWidth: 320 }}>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Border radius ({ops.settings.borderRadius}px)
              </Typography>
              <Slider
                size="small"
                min={0}
                max={32}
                step={1}
                value={ops.settings.borderRadius}
                onChange={(_, value) => ops.updateField('borderRadius', Number(value))}
                valueLabelDisplay="auto"
              />
            </Box>
          </Stack>
        </Box>

        <Divider />

        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Model defaults
          </Typography>
          <TextField
            select
            label="Default model"
            value={ops.settings.model}
            onChange={(e) => ops.updateField('model', e.target.value)}
            sx={{ minWidth: 280 }}
          >
            {genticDefaultModelOptions.map((option) => (
              <MenuItem key={option.id} value={option.id} disabled={option.disabled}>
                {option.label}
                {option.disabled ? ' (coming soon)' : ''}
              </MenuItem>
            ))}
          </TextField>
        </Box>

        <Divider />

        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Chat behavior
          </Typography>
          <Stack spacing={1}>
            <FormControlLabel
              control={
                <Switch
                  checked={ops.settings.voiceEnabled}
                  onChange={(e) => ops.updateField('voiceEnabled', e.target.checked)}
                />
              }
              label="Enable voice"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={ops.settings.showVideos}
                  onChange={(e) => ops.updateField('showVideos', e.target.checked)}
                />
              }
              label="Show video snippets"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={ops.settings.showFollowups}
                  onChange={(e) => ops.updateField('showFollowups', e.target.checked)}
                />
              }
              label="Show follow-up questions"
            />
          </Stack>
        </Box>

        <Divider />

        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>
            Chat appearance
          </Typography>
          <Stack spacing={2}>
            <TextField
              select
              label="Chat theme preset"
              value={ops.settings.theme}
              onChange={(e) => ops.updateField('theme', e.target.value)}
              sx={{ minWidth: 280 }}
            >
              <MenuItem value="modern">Modern</MenuItem>
              <MenuItem value="simple">Simple</MenuItem>
              <MenuItem value="dashboard">Dashboard</MenuItem>
              <MenuItem value="custom">Custom CSS</MenuItem>
            </TextField>
            {ops.settings.theme === 'custom' ? (
              <TextField
                label="Custom CSS"
                placeholder={'.chat-root { border-radius: 12px; }'}
                value={ops.settings.customCss}
                onChange={(e) => ops.updateField('customCss', e.target.value)}
                fullWidth
                multiline
                minRows={4}
              />
            ) : null}
          </Stack>
        </Box>

        <Box>
          <Button
            variant="contained"
            onClick={() => void ops.save()}
            disabled={ops.saving}
            startIcon={ops.saving ? <CircularProgress size={18} /> : undefined}
            color={ops.saved ? 'success' : 'primary'}
          >
            {ops.saving ? 'Saving…' : ops.saved ? 'Saved' : 'Save settings'}
          </Button>
        </Box>
      </Stack>
    </Box>
  );
}
