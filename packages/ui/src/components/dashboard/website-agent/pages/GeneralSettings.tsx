// @ts-nocheck
"use client";

import React from 'react';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  Switch,
  FormControlLabel,
  FormGroup,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  Alert,
  AlertTitle,
  Divider,
} from '@mui/material';
import {
  Language,
  AccessTime,
  Notifications,
  Security,
  Save,
} from '@mui/icons-material';

interface GeneralSettingsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface GeneralPreferences {
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  autoSave: boolean;
  sessionTimeout: number;
  defaultPageSize: number;
  enableAnalytics: boolean;
  enableNotifications: boolean;
  enableSounds: boolean;
}

const mockPreferences: GeneralPreferences = {
  language: 'en',
  timezone: 'America/New_York',
  dateFormat: 'MM/DD/YYYY',
  timeFormat: '12h',
  autoSave: true,
  sessionTimeout: 30,
  defaultPageSize: 25,
  enableAnalytics: true,
  enableNotifications: true,
  enableSounds: false,
};

export default function GeneralSettings({ variant = 'standard' }: GeneralSettingsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [preferences, setPreferences] = React.useState<GeneralPreferences>(mockPreferences);

  const handlePreferenceChange = (field: keyof GeneralPreferences, value: any) => {
    setPreferences(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    console.log('General settings saved:', preferences);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        General Settings
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Configure general application preferences and behavior.
      </Typography>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Localization */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Localization
              </Typography>
              <Grid container spacing={spacing}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Language</InputLabel>
                    <Select
                      value={preferences.language}
                      label="Language"
                      onChange={(e) => handlePreferenceChange('language', e.target.value)}
                    >
                      <MenuItem value="en">English</MenuItem>
                      <MenuItem value="es">Spanish</MenuItem>
                      <MenuItem value="fr">French</MenuItem>
                      <MenuItem value="de">German</MenuItem>
                      <MenuItem value="ja">Japanese</MenuItem>
                      <MenuItem value="zh">Chinese</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Timezone</InputLabel>
                    <Select
                      value={preferences.timezone}
                      label="Timezone"
                      onChange={(e) => handlePreferenceChange('timezone', e.target.value)}
                    >
                      <MenuItem value="America/New_York">Eastern Time</MenuItem>
                      <MenuItem value="America/Chicago">Central Time</MenuItem>
                      <MenuItem value="America/Denver">Mountain Time</MenuItem>
                      <MenuItem value="America/Los_Angeles">Pacific Time</MenuItem>
                      <MenuItem value="Europe/London">London</MenuItem>
                      <MenuItem value="Europe/Paris">Paris</MenuItem>
                      <MenuItem value="Asia/Tokyo">Tokyo</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Date Format</InputLabel>
                    <Select
                      value={preferences.dateFormat}
                      label="Date Format"
                      onChange={(e) => handlePreferenceChange('dateFormat', e.target.value)}
                    >
                      <MenuItem value="MM/DD/YYYY">MM/DD/YYYY</MenuItem>
                      <MenuItem value="DD/MM/YYYY">DD/MM/YYYY</MenuItem>
                      <MenuItem value="YYYY-MM-DD">YYYY-MM-DD</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <FormControl fullWidth>
                    <InputLabel>Time Format</InputLabel>
                    <Select
                      value={preferences.timeFormat}
                      label="Time Format"
                      onChange={(e) => handlePreferenceChange('timeFormat', e.target.value)}
                    >
                      <MenuItem value="12h">12-hour</MenuItem>
                      <MenuItem value="24h">24-hour</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Application Behavior */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Application Behavior
              </Typography>
              <FormGroup>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.autoSave}
                      onChange={(e) => handlePreferenceChange('autoSave', e.target.checked)}
                    />
                  }
                  label="Auto-save changes"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.enableAnalytics}
                      onChange={(e) => handlePreferenceChange('enableAnalytics', e.target.checked)}
                    />
                  }
                  label="Enable usage analytics"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.enableNotifications}
                      onChange={(e) => handlePreferenceChange('enableNotifications', e.target.checked)}
                    />
                  }
                  label="Enable in-app notifications"
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.enableSounds}
                      onChange={(e) => handlePreferenceChange('enableSounds', e.target.checked)}
                    />
                  }
                  label="Enable notification sounds"
                />
              </FormGroup>
              
              <Divider sx={{ my: spacing * 2 }} />
              
              <Grid container spacing={spacing}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Session Timeout (minutes)"
                    type="number"
                    value={preferences.sessionTimeout}
                    onChange={(e) => handlePreferenceChange('sessionTimeout', parseInt(e.target.value))}
                    inputProps={{ min: 5, max: 480 }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Default Page Size"
                    type="number"
                    value={preferences.defaultPageSize}
                    onChange={(e) => handlePreferenceChange('defaultPageSize', parseInt(e.target.value))}
                    inputProps={{ min: 10, max: 100 }}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Information */}
        <Grid size={{ xs: 12 }}>
          <Alert severity="info">
            <AlertTitle>General Settings</AlertTitle>
            These settings affect the overall behavior and appearance of the application. 
            Changes will be applied immediately and saved automatically.
          </Alert>
        </Grid>

        {/* Save Button */}
        <Grid size={{ xs: 12 }}>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              startIcon={<Save />}
              onClick={handleSave}
            >
              Save Settings
            </Button>
          </Box>
        </Grid>
      </Grid>
    </Box>
  );
} 