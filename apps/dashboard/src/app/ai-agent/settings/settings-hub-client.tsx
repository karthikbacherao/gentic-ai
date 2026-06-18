// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Avatar from '@mui/material/Avatar';
import { useRouter } from 'next/navigation';
import { Group, Notifications, Api, Tune } from '@mui/icons-material';
import { genticSettingsPage } from '@/cms/gentic-dashboard';

const categoryIcons: Record<string, React.ReactNode> = {
  general: <Tune />,
  users: <Group />,
  branding: <Tune />,
  notifications: <Notifications />,
  api: <Api />,
};

export default function SettingsHubClient() {
  const router = useRouter();

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          {genticSettingsPage.title}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {genticSettingsPage.subtitle}
        </Typography>
      </Box>

      <Grid container spacing={3}>
        {genticSettingsPage.categories.map((category) => (
          <Grid key={category.id} size={{ xs: 12, sm: 6, lg: 4 }}>
            <Card
              sx={{
                height: '100%',
                cursor: 'pointer',
                transition: 'all 0.2s ease-in-out',
                '&:hover': { transform: 'translateY(-2px)', boxShadow: 3 },
              }}
              onClick={() => router.push(category.path)}
            >
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <Avatar sx={{ width: 56, height: 56, mx: 'auto', mb: 2 }}>
                  {categoryIcons[category.id] ?? <Tune />}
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
    </Box>
  );
}
