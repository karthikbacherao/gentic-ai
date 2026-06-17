'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import { genticNotificationsSettingsPage } from '@/cms/gentic-dashboard';
import { useSettingsOps } from '@/lib/gentic/settings/use-settings-ops';

export default function SettingsNotificationsClient() {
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
        {genticNotificationsSettingsPage.title}
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        {genticNotificationsSettingsPage.subtitle}
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}
      {ops.saved ? <Alert severity="success" sx={{ mb: 2 }}>Preferences saved</Alert> : null}

      <Stack spacing={1}>
        <FormControlLabel
          control={
            <Switch
              checked={ops.settings.voiceEnabled}
              onChange={(e) => ops.updateField('voiceEnabled', e.target.checked)}
            />
          }
          label="Voice responses enabled"
        />
        <FormControlLabel
          control={
            <Switch
              checked={ops.settings.showVideos}
              onChange={(e) => ops.updateField('showVideos', e.target.checked)}
            />
          }
          label="Show video attachments in chat"
        />
        <FormControlLabel
          control={
            <Switch
              checked={ops.settings.showFollowups}
              onChange={(e) => ops.updateField('showFollowups', e.target.checked)}
            />
          }
          label="Show follow-up suggestions"
        />
        <Button
          sx={{ mt: 2, alignSelf: 'flex-start' }}
          variant="contained"
          startIcon={<SaveIcon />}
          disabled={ops.saving}
          onClick={() => void ops.save()}
        >
          Save preferences
        </Button>
      </Stack>
    </Box>
  );
}
