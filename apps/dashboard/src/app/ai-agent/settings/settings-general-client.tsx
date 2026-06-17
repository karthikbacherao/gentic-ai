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
import { genticGeneralSettingsPage } from '@/cms/gentic-dashboard';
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
            Model defaults
          </Typography>
          <TextField
            select
            label="Default model"
            value={ops.settings.model}
            onChange={(e) => ops.updateField('model', e.target.value)}
            sx={{ minWidth: 280 }}
          >
            <MenuItem value="gpt-4o-mini">GPT-4o Mini</MenuItem>
            <MenuItem value="gpt-4o">GPT-4o</MenuItem>
            <MenuItem value="gemini-1.5-pro">Gemini 1.5 Pro</MenuItem>
            <MenuItem value="claude-3-haiku">Claude 3 Haiku</MenuItem>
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
            Appearance
          </Typography>
          <Stack spacing={2}>
            <TextField
              select
              label="Theme preset"
              value={ops.settings.theme}
              onChange={(e) => ops.updateField('theme', e.target.value)}
              sx={{ minWidth: 280 }}
            >
              <MenuItem value="modern">Modern</MenuItem>
              <MenuItem value="simple">Simple</MenuItem>
              <MenuItem value="dashboard">Dashboard</MenuItem>
              <MenuItem value="custom">Custom CSS</MenuItem>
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
              label="Density"
              value={ops.settings.density}
              onChange={(e) =>
                ops.updateField(
                  'density',
                  e.target.value as 'compact' | 'standard' | 'comfortable',
                )
              }
              sx={{ minWidth: 280 }}
            >
              <MenuItem value="compact">Compact</MenuItem>
              <MenuItem value="standard">Standard</MenuItem>
              <MenuItem value="comfortable">Comfortable</MenuItem>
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
