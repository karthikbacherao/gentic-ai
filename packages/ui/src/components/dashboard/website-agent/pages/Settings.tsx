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
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  ListItemButton,
  Avatar,
  Divider,
} from '@mui/material';
import {
  Person,
  Group,
  Api,
  Notifications,
  Security,
  Settings as SettingsIcon,
} from '@mui/icons-material';

interface SettingsProps {
  variant?: 'standard' | 'compact' | 'dense';
}

const settingsCategories = [
  {
    id: 'account',
    title: 'Account Settings',
    description: 'Manage your profile, preferences, and account information',
    icon: <Person />,
    page: 'settings/account',
    color: 'primary.main',
  },
  {
    id: 'team',
    title: 'Team Management',
    description: 'Manage team members, roles, and permissions',
    icon: <Group />,
    page: 'settings/team',
    color: 'secondary.main',
  },
  {
    id: 'api',
    title: 'API & Integrations',
    description: 'Manage API keys, webhooks, and third-party integrations',
    icon: <Api />,
    page: 'settings/api',
    color: 'success.main',
  },
  {
    id: 'notifications',
    title: 'Notifications',
    description: 'Configure email, SMS, and in-app notification preferences',
    icon: <Notifications />,
    page: 'settings/notifications',
    color: 'warning.main',
  },
];

export default function Settings({ variant = 'standard' }: SettingsProps) {
  const spacing = variant === 'compact' ? 2 : variant === 'dense' ? 1 : 3;
  const router = useRouter();

  const handleSettingsClick = (page: string) => {
    router.push(`/website-agent/${page}`);
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' }, mx: 'auto', overflowX: 'hidden', p: spacing }}>
      <Typography variant="h4" gutterBottom sx={{ mb: spacing * 2 }}>
        Settings
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mb: spacing * 3 }}>
        Manage your account, team, integrations, and notification preferences.
      </Typography>

      {/* Settings Categories */}
      <Grid container spacing={spacing} sx={{ width: '100%', overflowX: 'hidden' }}>
        {settingsCategories.map((category) => (
          <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={category.id}>
            <Card 
              sx={{ 
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.2s ease-in-out',
                '&:hover': {
                  transform: 'translateY(-2px)',
                  boxShadow: 3,
                },
              }}
              onClick={() => handleSettingsClick(category.page)}
            >
              <CardContent sx={{ textAlign: 'center', p: spacing * 2 }}>
                <Avatar 
                  sx={{ 
                    width: 64, 
                    height: 64, 
                    mx: 'auto', 
                    mb: 2,
                    bgcolor: category.color,
                  }}
                >
                  {category.icon}
                </Avatar>
                <Typography variant="h6" gutterBottom>
                  {category.title}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {category.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Quick Settings */}
      <Card sx={{ mt: spacing * 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom sx={{ mb: spacing * 2 }}>
            Quick Settings
          </Typography>
          <List>
            <ListItem disablePadding>
              <ListItemButton onClick={() => router.push('/website-agent/settings/general')}>
                <ListItemIcon>
                  <Security />
                </ListItemIcon>
                <ListItemText 
                  primary="Security & Privacy"
                  secondary="Manage password, two-factor authentication, and privacy settings"
                />
              </ListItemButton>
            </ListItem>
            <Divider />
            <ListItem disablePadding>
              <ListItemButton onClick={() => router.push('/website-agent/settings/general')}>
                <ListItemIcon>
                  <SettingsIcon />
                </ListItemIcon>
                <ListItemText 
                  primary="Preferences"
                  secondary="Language, timezone, and display preferences"
                />
              </ListItemButton>
            </ListItem>
          </List>
        </CardContent>
      </Card>
    </Box>
  );
} 