// @ts-nocheck
"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Card,
  CardContent,
  Typography,
  Grid,
  TextField,
  Button,
  Avatar,
  Divider,
  Switch,
  FormControlLabel,
  FormGroup,
  Alert,
  AlertTitle,
} from '@mui/material';
import {
  Person,
  Email,
  Phone,
  Language,
  AccessTime,
  Save,
  Cancel,
} from '@mui/icons-material';

interface AccountSettingsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  company: string;
  role: string;
  avatar: string;
  timezone: string;
  language: string;
}

const mockUserProfile: UserProfile = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phone: '+1 (555) 123-4567',
  company: 'Acme Corporation',
  role: 'Administrator',
  avatar: '/static/images/avatar/1.jpg',
  timezone: 'America/New_York',
  language: 'English',
};

export default function AccountSettings({ variant = 'standard' }: AccountSettingsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const router = useRouter();
  const [profile, setProfile] = React.useState<UserProfile>(mockUserProfile);
  const [isEditing, setIsEditing] = React.useState(false);
  const [notifications, setNotifications] = React.useState({
    emailNotifications: true,
    smsNotifications: false,
    inAppNotifications: true,
    marketingEmails: false,
    securityAlerts: true,
  });

  const handleProfileChange = (field: keyof UserProfile, value: string) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const handleNotificationChange = (field: string, value: boolean) => {
    setNotifications(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = () => {
    // Save profile changes
    setIsEditing(false);
    console.log('Profile saved:', profile);
  };

  const handleCancel = () => {
    setProfile(mockUserProfile);
    setIsEditing(false);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Account Settings
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Manage your profile information and account preferences.
      </Typography>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Profile Information */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: spacing * 2 }}>
                <Typography variant="h6">
                  Profile Information
                </Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  {isEditing ? (
                    <>
                      <Button
                        variant="contained"
                        startIcon={<Save />}
                        onClick={handleSave}
                        size="small"
                      >
                        Save
                      </Button>
                      <Button
                        variant="outlined"
                        startIcon={<Cancel />}
                        onClick={handleCancel}
                        size="small"
                      >
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outlined"
                      onClick={() => setIsEditing(true)}
                      size="small"
                    >
                      Edit Profile
                    </Button>
                  )}
                </Box>
              </Box>

              <Grid container spacing={spacing}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="First Name"
                    value={profile.firstName}
                    onChange={(e) => handleProfileChange('firstName', e.target.value)}
                    disabled={!isEditing}
                    InputProps={{
                      startAdornment: <Person sx={{ mr: 1, color: 'text.secondary' }} />,
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Last Name"
                    value={profile.lastName}
                    onChange={(e) => handleProfileChange('lastName', e.target.value)}
                    disabled={!isEditing}
                  />
                </Grid>
                <Grid size={{ xs: 12 }}>
                  <TextField
                    fullWidth
                    label="Email"
                    type="email"
                    value={profile.email}
                    onChange={(e) => handleProfileChange('email', e.target.value)}
                    disabled={!isEditing}
                    InputProps={{
                      startAdornment: <Email sx={{ mr: 1, color: 'text.secondary' }} />,
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Phone"
                    value={profile.phone}
                    onChange={(e) => handleProfileChange('phone', e.target.value)}
                    disabled={!isEditing}
                    InputProps={{
                      startAdornment: <Phone sx={{ mr: 1, color: 'text.secondary' }} />,
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Company"
                    value={profile.company}
                    onChange={(e) => handleProfileChange('company', e.target.value)}
                    disabled={!isEditing}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Timezone"
                    value={profile.timezone}
                    onChange={(e) => handleProfileChange('timezone', e.target.value)}
                    disabled={!isEditing}
                    InputProps={{
                      startAdornment: <AccessTime sx={{ mr: 1, color: 'text.secondary' }} />,
                    }}
                  />
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <TextField
                    fullWidth
                    label="Language"
                    value={profile.language}
                    onChange={(e) => handleProfileChange('language', e.target.value)}
                    disabled={!isEditing}
                    InputProps={{
                      startAdornment: <Language sx={{ mr: 1, color: 'text.secondary' }} />,
                    }}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Grid>

        {/* Profile Avatar */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Card>
            <CardContent sx={{ textAlign: 'center' }}>
              <Avatar
                src={profile.avatar}
                sx={{ width: 120, height: 120, mx: 'auto', mb: 2 }}
              />
              <Typography variant="h6" gutterBottom>
                {profile.firstName} {profile.lastName}
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                {profile.role}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {profile.company}
              </Typography>
              {isEditing && (
                <Button
                  variant="outlined"
                  sx={{ mt: 2 }}
                  size="small"
                >
                  Change Avatar
                </Button>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Notification Preferences */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
                Notification Preferences
              </Typography>
              <FormGroup>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={notifications.emailNotifications}
                          onChange={(e) => handleNotificationChange('emailNotifications', e.target.checked)}
                        />
                      }
                      label="Email Notifications"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={notifications.smsNotifications}
                          onChange={(e) => handleNotificationChange('smsNotifications', e.target.checked)}
                        />
                      }
                      label="SMS Notifications"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={notifications.inAppNotifications}
                          onChange={(e) => handleNotificationChange('inAppNotifications', e.target.checked)}
                        />
                      }
                      label="In-App Notifications"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={notifications.marketingEmails}
                          onChange={(e) => handleNotificationChange('marketingEmails', e.target.checked)}
                        />
                      }
                      label="Marketing Emails"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={notifications.securityAlerts}
                          onChange={(e) => handleNotificationChange('securityAlerts', e.target.checked)}
                        />
                      }
                      label="Security Alerts"
                    />
                  </Grid>
                </Grid>
              </FormGroup>
            </CardContent>
          </Card>
        </Grid>

        {/* Security Information */}
        <Grid size={{ xs: 12 }}>
          <Alert severity="info">
            <AlertTitle>Security</AlertTitle>
            For security-related settings like password changes and two-factor authentication, 
            please visit the{' '}
            <Button 
              variant="text" 
              size="small" 
              onClick={() => router.push('/website-agent/settings/general')}
              sx={{ p: 0, minWidth: 'auto', textTransform: 'none', fontWeight: 'bold' }}
            >
              Security & Privacy
            </Button>{' '}
            section.
          </Alert>
        </Grid>
      </Grid>
    </Box>
  );
} 