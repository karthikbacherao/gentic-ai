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
import { Security, Gavel, Lock, Group } from '@mui/icons-material';
import { genticSecurityPage } from '@/cms/gentic-dashboard';
import { useObservabilitySummary } from '@/lib/gentic/observability/use-observability-ops';

const icons: Record<string, React.ReactNode> = {
  audit: <Gavel />,
  pii: <Security />,
  rbac: <Group />,
  encryption: <Lock />,
};

export default function SecurityHubClient() {
  const router = useRouter();
  const { summary } = useObservabilitySummary();

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1700px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticSecurityPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticSecurityPage.subtitle}
      </Typography>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Integration audits (7d)
              </Typography>
              <Typography variant="h5">{summary.integrationAuditsLast7d}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                PII redactions
              </Typography>
              <Typography variant="h5">{summary.totalRedactions}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Activity events (7d)
              </Typography>
              <Typography variant="h5">{summary.activityLast7d}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {genticSecurityPage.categories.map((category) => (
          <Grid key={category.id} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card sx={{ cursor: 'pointer', '&:hover': { boxShadow: 3 } }} onClick={() => router.push(category.path)}>
              <CardContent sx={{ textAlign: 'center', p: 3 }}>
                <Avatar sx={{ mx: 'auto', mb: 2 }}>{icons[category.id]}</Avatar>
                <Typography variant="h6">{category.title}</Typography>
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
