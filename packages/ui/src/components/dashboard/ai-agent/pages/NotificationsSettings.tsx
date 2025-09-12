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
  Divider,
  Alert,
  AlertTitle,
  TextField,
  Button,
  Chip,
  List,
  ListItem,
  ListItemText,
  ListItemIcon,
} from '@mui/material';
import {
  Email,
  Sms,
  Notifications,
  NotificationsActive,
  NotificationsOff,
  Security,
  Warning,
  Info,
} from '@mui/icons-material';

interface NotificationsSettingsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

interface NotificationPreferences {
  email: {
    enabled: boolean;
    address: string;
    types: {
      conversationAlerts: boolean;
      agentUpdates: boolean;
      systemMaintenance: boolean;
      securityAlerts: boolean;
      billingNotifications: boolean;
      marketingEmails: boolean;
    };
  };
  sms: {
    enabled: boolean;
    number: string;
    types: {
      urgentAlerts: boolean;
      securityAlerts: boolean;
    };
  };
  inApp: {
    enabled: boolean;
    types: {
      conversationAlerts: boolean;
      agentUpdates: boolean;
      systemNotifications: boolean;
      securityAlerts: boolean;
    };
  };
}

const mockPreferences: NotificationPreferences = {
  email: {
    enabled: true,
    address: 'john.doe@example.com',
    types: {
      conversationAlerts: true,
      agentUpdates: true,
      systemMaintenance: true,
      securityAlerts: true,
      billingNotifications: false,
      marketingEmails: false,
    },
  },
  sms: {
    enabled: false,
    number: '+1 (555) 123-4567',
    types: {
      urgentAlerts: true,
      securityAlerts: true,
    },
  },
  inApp: {
    enabled: true,
    types: {
      conversationAlerts: true,
      agentUpdates: true,
      systemNotifications: true,
      securityAlerts: true,
    },
  },
};

export default function NotificationsSettings({ variant = 'standard' }: NotificationsSettingsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const [preferences, setPreferences] = React.useState<NotificationPreferences>(mockPreferences);

  const handleEmailToggle = (enabled: boolean) => {
    setPreferences(prev => ({
      ...prev,
      email: { ...prev.email, enabled }
    }));
  };

  const handleSmsToggle = (enabled: boolean) => {
    setPreferences(prev => ({
      ...prev,
      sms: { ...prev.sms, enabled }
    }));
  };

  const handleInAppToggle = (enabled: boolean) => {
    setPreferences(prev => ({
      ...prev,
      inApp: { ...prev.inApp, enabled }
    }));
  };

  const handleEmailTypeToggle = (type: keyof NotificationPreferences['email']['types'], enabled: boolean) => {
    setPreferences(prev => ({
      ...prev,
      email: {
        ...prev.email,
        types: { ...prev.email.types, [type]: enabled }
      }
    }));
  };

  const handleSmsTypeToggle = (type: keyof NotificationPreferences['sms']['types'], enabled: boolean) => {
    setPreferences(prev => ({
      ...prev,
      sms: {
        ...prev.sms,
        types: { ...prev.sms.types, [type]: enabled }
      }
    }));
  };

  const handleInAppTypeToggle = (type: keyof NotificationPreferences['inApp']['types'], enabled: boolean) => {
    setPreferences(prev => ({
      ...prev,
      inApp: {
        ...prev.inApp,
        types: { ...prev.inApp.types, [type]: enabled }
      }
    }));
  };

  const handleEmailAddressChange = (address: string) => {
    setPreferences(prev => ({
      ...prev,
      email: { ...prev.email, address }
    }));
  };

  const handleSmsNumberChange = (number: string) => {
    setPreferences(prev => ({
      ...prev,
      sms: { ...prev.sms, number }
    }));
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Notification Preferences
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Configure how and when you receive notifications about your agents and account.
      </Typography>

      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {/* Email Notifications */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: spacing * 2 }}>
                <Email sx={{ mr: 1, color: 'primary.main' }} />
                <Typography variant="h6">
                  Email Notifications
                </Typography>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.email.enabled}
                      onChange={(e) => handleEmailToggle(e.target.checked)}
                    />
                  }
                  label=""
                  sx={{ ml: 'auto' }}
                />
              </Box>

              {preferences.email.enabled && (
                <>
                  <TextField
                    fullWidth
                    label="Email Address"
                    value={preferences.email.address}
                    onChange={(e) => handleEmailAddressChange(e.target.value)}
                    sx={{ mb: spacing * 2 }}
                  />
                  
                  <FormGroup>
                    <Typography variant="subtitle2" gutterBottom>
                      Notification Types
                    </Typography>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.email.types.conversationAlerts}
                          onChange={(e) => handleEmailTypeToggle('conversationAlerts', e.target.checked)}
                        />
                      }
                      label="Conversation Alerts"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.email.types.agentUpdates}
                          onChange={(e) => handleEmailTypeToggle('agentUpdates', e.target.checked)}
                        />
                      }
                      label="Agent Updates"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.email.types.systemMaintenance}
                          onChange={(e) => handleEmailTypeToggle('systemMaintenance', e.target.checked)}
                        />
                      }
                      label="System Maintenance"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.email.types.securityAlerts}
                          onChange={(e) => handleEmailTypeToggle('securityAlerts', e.target.checked)}
                        />
                      }
                      label="Security Alerts"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.email.types.billingNotifications}
                          onChange={(e) => handleEmailTypeToggle('billingNotifications', e.target.checked)}
                        />
                      }
                      label="Billing Notifications"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.email.types.marketingEmails}
                          onChange={(e) => handleEmailTypeToggle('marketingEmails', e.target.checked)}
                        />
                      }
                      label="Marketing Emails"
                    />
                  </FormGroup>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* SMS Notifications */}
        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: spacing * 2 }}>
                <Sms sx={{ mr: 1, color: 'secondary.main' }} />
                <Typography variant="h6">
                  SMS Notifications
                </Typography>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.sms.enabled}
                      onChange={(e) => handleSmsToggle(e.target.checked)}
                    />
                  }
                  label=""
                  sx={{ ml: 'auto' }}
                />
              </Box>

              {preferences.sms.enabled && (
                <>
                  <TextField
                    fullWidth
                    label="Phone Number"
                    value={preferences.sms.number}
                    onChange={(e) => handleSmsNumberChange(e.target.value)}
                    sx={{ mb: spacing * 2 }}
                  />
                  
                  <FormGroup>
                    <Typography variant="subtitle2" gutterBottom>
                      Notification Types
                    </Typography>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.sms.types.urgentAlerts}
                          onChange={(e) => handleSmsTypeToggle('urgentAlerts', e.target.checked)}
                        />
                      }
                      label="Urgent Alerts"
                    />
                    <FormControlLabel
                      control={
                        <Switch
                          checked={preferences.sms.types.securityAlerts}
                          onChange={(e) => handleSmsTypeToggle('securityAlerts', e.target.checked)}
                        />
                      }
                      label="Security Alerts"
                    />
                  </FormGroup>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* In-App Notifications */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: spacing * 2 }}>
                <Notifications sx={{ mr: 1, color: 'success.main' }} />
                <Typography variant="h6">
                  In-App Notifications
                </Typography>
                <FormControlLabel
                  control={
                    <Switch
                      checked={preferences.inApp.enabled}
                      onChange={(e) => handleInAppToggle(e.target.checked)}
                    />
                  }
                  label=""
                  sx={{ ml: 'auto' }}
                />
              </Box>

              {preferences.inApp.enabled && (
                <FormGroup>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={preferences.inApp.types.conversationAlerts}
                            onChange={(e) => handleInAppTypeToggle('conversationAlerts', e.target.checked)}
                          />
                        }
                        label="Conversation Alerts"
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={preferences.inApp.types.agentUpdates}
                            onChange={(e) => handleInAppTypeToggle('agentUpdates', e.target.checked)}
                          />
                        }
                        label="Agent Updates"
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={preferences.inApp.types.systemNotifications}
                            onChange={(e) => handleInAppTypeToggle('systemNotifications', e.target.checked)}
                          />
                        }
                        label="System Notifications"
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={preferences.inApp.types.securityAlerts}
                            onChange={(e) => handleInAppTypeToggle('securityAlerts', e.target.checked)}
                          />
                        }
                        label="Security Alerts"
                      />
                    </Grid>
                  </Grid>
                </FormGroup>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Notification Examples */}
        <Grid size={{ xs: 12 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Notification Examples
              </Typography>
              <List>
                <ListItem>
                  <ListItemIcon>
                    <Info color="info" />
                  </ListItemIcon>
                  <ListItemText
                    primary="Conversation Alerts"
                    secondary="New conversations, high-priority messages, and conversation escalations"
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <Notifications color="primary" />
                  </ListItemIcon>
                  <ListItemText
                    primary="Agent Updates"
                    secondary="Agent training completion, performance improvements, and configuration changes"
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <Warning color="warning" />
                  </ListItemIcon>
                  <ListItemText
                    primary="System Notifications"
                    secondary="Maintenance schedules, feature updates, and system status changes"
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <Security color="error" />
                  </ListItemIcon>
                  <ListItemText
                    primary="Security Alerts"
                    secondary="Suspicious activity, failed login attempts, and security policy changes"
                  />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        </Grid>

        {/* Information Alert */}
        <Grid size={{ xs: 12 }}>
          <Alert severity="info">
            <AlertTitle>Notification Delivery</AlertTitle>
            Notifications are sent based on your preferences. Critical security alerts may be sent regardless of your settings to ensure account safety.
          </Alert>
        </Grid>
      </Grid>
    </Box>
  );
} 