// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { useRouter } from 'next/navigation';
import { genticBillingPage } from '@/cms/gentic-dashboard';
import { useBillingOps } from '@/lib/gentic/observability/use-observability-ops';

export default function BillingHubClient() {
  const router = useRouter();
  const { billing } = useBillingOps();

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1100px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticBillingPage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticBillingPage.subtitle}
      </Typography>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Total cost (loaded rows)
              </Typography>
              <Typography variant="h5">${billing.totalCost.toFixed(2)}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Total tokens
              </Typography>
              <Typography variant="h5">{billing.totalTokens.toLocaleString()}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                Completed / failed
              </Typography>
              <Typography variant="h5">
                {billing.completedCount} / {billing.failedCount}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {genticBillingPage.categories.map((category) => (
          <Grid key={category.id} size={{ xs: 12, sm: 4 }}>
            <Card sx={{ cursor: 'pointer', '&:hover': { boxShadow: 3 } }} onClick={() => router.push(category.path)}>
              <CardContent>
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
