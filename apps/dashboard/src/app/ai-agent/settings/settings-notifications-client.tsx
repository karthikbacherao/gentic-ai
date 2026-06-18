'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  FormControlLabel,
  FormGroup,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import Skeleton from '@mui/material/Skeleton';
import { genticNotificationsSettingsPage } from '@/cms/gentic-dashboard';
import { useSettingsOps } from '@/lib/gentic/settings/use-settings-ops';

export default function SettingsNotificationsClient() {
  const ops = useSettingsOps();

  if (ops.authLoading || ops.loading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="text" width={280} height={40} />
        <Skeleton variant="rounded" width="100%" height={180} />
      </Stack>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '900px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticNotificationsSettingsPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticNotificationsSettingsPage.subtitle}
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}
      {ops.saved ? <Alert severity="success" sx={{ mb: 2 }}>Preferences saved</Alert> : null}

      <Stack spacing={3}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Chat widget behavior
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Control how the agent responds in the playground and embedded widget surfaces.
            </Typography>
            <FormGroup>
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
            </FormGroup>
          </CardContent>
        </Card>

        <Divider />

        <Button
          variant="contained"
          startIcon={<SaveIcon />}
          disabled={ops.saving}
          onClick={() => void ops.save()}
          sx={{ alignSelf: 'flex-start' }}
        >
          Save preferences
        </Button>
      </Stack>
    </Box>
  );
}
