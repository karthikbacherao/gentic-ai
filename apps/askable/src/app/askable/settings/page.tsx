"use client";

import * as React from 'react';
import { Box, Button, FormControlLabel, Switch, TextField, Stack, MenuItem, Typography, Divider, Skeleton, CircularProgress } from '@mui/material';
import { loadAskableSettings, saveAskableSettings } from '@repo/lib/services';
import { useAuth } from '@/contexts/AuthContext';
import { PageHeader } from '@repo/ui/dashboard';

export default function SettingsPage() {
  const { getAuthHeaders } = useAuth();
  const [model, setModel] = React.useState('gpt-4o-mini');
  const [voiceEnabled, setVoiceEnabled] = React.useState(true);
  const [showVideos, setShowVideos] = React.useState(true);
  const [showFollowups, setShowFollowups] = React.useState(true);
  const [theme, setTheme] = React.useState('dashboard');
  const [customCss, setCustomCss] = React.useState('');

  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  React.useEffect(() => {
    const authHeaders = getAuthHeaders();
    if (Object.keys(authHeaders).length === 0) {
      setLoading(false);
      return;
    }
    loadAskableSettings(authHeaders)
      .then((s: any) => {
        setModel(s.model);
        setVoiceEnabled(s.voiceEnabled);
        setShowVideos(s.showVideos);
        setShowFollowups(s.showFollowups);
        // Map any legacy theme values to supported ids
        const incomingTheme = s.theme;
        const mapped = incomingTheme === 'modern' ? 'material'
          : incomingTheme === 'simple' ? 'base'
          : incomingTheme;
        setTheme(mapped);
        setCustomCss(s.customCss);
        setLoading(false);
      })
      .catch((error) => {
        console.error('Error loading settings:', error);
        setLoading(false);
      });
  }, [getAuthHeaders]);

  return (
    <>
      <PageHeader title="Settings" subtitle="Configure model and chat page options." />
      <Stack spacing={3}>
        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>Model Settings</Typography>
          {loading ? <Skeleton variant="rounded" width={260} height={40} /> : (
            <TextField select label="Model" value={model} onChange={(e) => setModel(e.target.value)} sx={{ minWidth: 260 }}>
              <MenuItem value="gpt-4o-mini">GPT-4o Mini</MenuItem>
              <MenuItem value="gemini-1.5-pro">Gemini 1.5 Pro</MenuItem>
              <MenuItem value="claude-3-haiku">Claude 3 Haiku</MenuItem>
            </TextField>
          )}
        </Box>

        <Divider />

        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>Chat Page</Typography>
          {loading ? (
            <Stack spacing={1}>
              <Skeleton variant="rounded" width={240} height={32} />
              <Skeleton variant="rounded" width={280} height={32} />
              <Skeleton variant="rounded" width={300} height={32} />
            </Stack>
          ) : (
            <Stack spacing={1}>
              <FormControlLabel control={<Switch checked={voiceEnabled} onChange={(e) => setVoiceEnabled(e.target.checked)} />} label="Enable voice" />
              <FormControlLabel control={<Switch checked={showVideos} onChange={(e) => setShowVideos(e.target.checked)} />} label="Show video snippets" />
              <FormControlLabel control={<Switch checked={showFollowups} onChange={(e) => setShowFollowups(e.target.checked)} />} label="Show follow-up questions" />
            </Stack>
          )}
        </Box>

        <Divider />

        <Box>
          <Typography variant="h6" sx={{ mb: 1 }}>Theme</Typography>
          {loading ? <Skeleton variant="rounded" width={260} height={40} /> : (
            <Stack spacing={2}>
              <TextField select label="Theme" value={theme} onChange={(e) => setTheme(e.target.value)} sx={{ minWidth: 260 }}>
                <MenuItem value="base">Base Theme</MenuItem>
                <MenuItem value="material">Material Theme</MenuItem>
                <MenuItem value="dashboard">Dashboard Theme</MenuItem>
                <MenuItem value="grayscale">Grayscale Theme</MenuItem>
                <MenuItem value="gradient">Gradient Modern Theme</MenuItem>
                <MenuItem value="radix">Radix Theme</MenuItem>
                <MenuItem value="shadcn">Shadcn Theme</MenuItem>
                <MenuItem value="custom">Custom CSS</MenuItem>
              </TextField>
              {theme === 'custom' && (
                loading ? <Skeleton variant="rounded" width="100%" height={120} /> : (
                  <TextField
                    label="Custom CSS"
                    placeholder={'.chat-root { border-radius: 12px; }'}
                    value={customCss}
                    onChange={(e) => setCustomCss(e.target.value)}
                    fullWidth
                    multiline
                    minRows={4}
                  />
                )
              )}
              <Typography variant="caption" color="text.secondary">
                Themes affect chat and dashboard components. Base/Material/Dashboard/Grayscale/Gradient/Radix/Shadcn are supported. Use Custom CSS to fine-tune styles.
              </Typography>
            </Stack>
          )}
        </Box>

        <Box>
          <Button
            variant="contained"
            onClick={async () => {
              try {
                setSaving(true);
                setSaved(false);
                await saveAskableSettings({ model, voiceEnabled, showVideos, showFollowups, theme, customCss }, getAuthHeaders());
                setSaved(true);
                setTimeout(() => setSaved(false), 2000);
              } finally {
                setSaving(false);
              }
            }}
            disabled={saving}
            startIcon={saving ? <CircularProgress size={18} /> : undefined}
            color={saved ? 'success' : 'primary'}
          >
            {saving ? 'Saving…' : saved ? 'Done!' : 'Save'}
          </Button>
        </Box>
      </Stack>
    </>
  );
}


