'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Divider,
  Slider,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import SaveIcon from '@mui/icons-material/Save';
import Skeleton from '@mui/material/Skeleton';
import { genticBrandingSettingsPage } from '@/cms/gentic-dashboard';
import { useSettingsOps } from '@/lib/gentic/settings/use-settings-ops';

export default function SettingsBrandingClient() {
  const ops = useSettingsOps();

  if (ops.authLoading || ops.loading) {
    return (
      <Stack spacing={2}>
        <Skeleton variant="text" width={280} height={40} />
        <Skeleton variant="rounded" width="100%" height={160} />
        <Skeleton variant="rounded" width="100%" height={120} />
      </Stack>
    );
  }

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '900px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticBrandingSettingsPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticBrandingSettingsPage.subtitle}
      </Typography>

      {ops.error ? <Alert severity="error" sx={{ mb: 2 }}>{ops.error}</Alert> : null}
      {ops.saved ? <Alert severity="success" sx={{ mb: 2 }}>Branding saved</Alert> : null}

      <Stack spacing={3}>
        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Widget theme & colors
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Customer-facing chat widget appearance stored in AskbSettings for your tenant.
            </Typography>
            <Stack spacing={2}>
              <TextField
                label="Widget theme preset"
                value={ops.settings.theme}
                onChange={(e) => ops.updateField('theme', e.target.value)}
                fullWidth
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  label="Primary color"
                  value={ops.settings.primaryColor}
                  onChange={(e) => ops.updateField('primaryColor', e.target.value)}
                  fullWidth
                  placeholder="#1976d2"
                />
                <TextField
                  label="Secondary color"
                  value={ops.settings.secondaryColor}
                  onChange={(e) => ops.updateField('secondaryColor', e.target.value)}
                  fullWidth
                  placeholder="#dc004e"
                />
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Border radius
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Round corners on widget surfaces, buttons, and input fields ({ops.settings.borderRadius}px).
            </Typography>
            <Slider
              value={ops.settings.borderRadius}
              min={0}
              max={24}
              step={1}
              valueLabelDisplay="auto"
              onChange={(_, value) => ops.updateField('borderRadius', value as number)}
            />
          </CardContent>
        </Card>

        <Card variant="outlined">
          <CardContent>
            <Typography variant="h6" sx={{ mb: 1 }}>
              Custom CSS
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Optional CSS appended to the embedded widget. Use for fine-grained layout or typography overrides.
            </Typography>
            <TextField
              label="Custom CSS"
              value={ops.settings.customCss}
              onChange={(e) => ops.updateField('customCss', e.target.value)}
              multiline
              minRows={6}
              fullWidth
              placeholder={`.gentic-widget {\n  font-family: Inter, sans-serif;\n}`}
              slotProps={{
                input: {
                  sx: { fontFamily: 'monospace', fontSize: '0.875rem' },
                },
              }}
            />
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
          Save branding
        </Button>
      </Stack>
    </Box>
  );
}
