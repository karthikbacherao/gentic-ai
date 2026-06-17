'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Slider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { genticBrandingSettingsPage } from '@/cms/gentic-dashboard';
import { useSettingsOps } from '@/lib/gentic/settings/use-settings-ops';

export default function SettingsBrandingClient() {
  const ops = useSettingsOps();

  if (ops.authLoading || ops.loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 720 }}>
      <Typography variant="h4" gutterBottom>
        {genticBrandingSettingsPage.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {genticBrandingSettingsPage.subtitle}
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}
      {ops.saved ? <Alert severity="success" sx={{ mb: 2 }}>Branding saved</Alert> : null}

      <Stack spacing={2}>
        <TextField
          label="Widget theme preset"
          value={ops.settings.theme}
          onChange={(e) => ops.updateField('theme', e.target.value)}
        />
        <TextField
          label="Primary color"
          value={ops.settings.primaryColor}
          onChange={(e) => ops.updateField('primaryColor', e.target.value)}
        />
        <TextField
          label="Secondary color"
          value={ops.settings.secondaryColor}
          onChange={(e) => ops.updateField('secondaryColor', e.target.value)}
        />
        <Typography variant="body2">Border radius: {ops.settings.borderRadius}px</Typography>
        <Slider
          value={ops.settings.borderRadius}
          min={0}
          max={24}
          step={1}
          onChange={(_, value) => ops.updateField('borderRadius', value as number)}
        />
        <TextField
          label="Custom CSS"
          value={ops.settings.customCss}
          onChange={(e) => ops.updateField('customCss', e.target.value)}
          multiline
          minRows={4}
        />
        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          disabled={ops.saving}
          onClick={() => void ops.save()}
        >
          Save branding
        </Button>
      </Stack>
    </Box>
  );
}
