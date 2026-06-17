// @ts-nocheck
'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import { useRouter } from 'next/navigation';
import { genticCompliancePage } from '@/cms/gentic-dashboard';
import { useObservabilitySummary, usePiiOps } from '@/lib/gentic/observability/use-observability-ops';

export default function ComplianceHubClient() {
  const router = useRouter();
  const { summary } = useObservabilitySummary();
  const pii = usePiiOps();

  return (
    <Box sx={{ width: '100%', maxWidth: { sm: '100%', md: '1100px' } }}>
      <Typography variant="h4" gutterBottom>
        {genticCompliancePage.title}
      </Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
        {genticCompliancePage.subtitle}
      </Typography>

      <Grid container spacing={2} sx={{ mb: 4 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="body2" color="text.secondary">
                PII redactions
              </Typography>
              <Typography variant="h5">{pii.summary?.totalRedactions ?? summary.totalRedactions}</Typography>
            </CardContent>
          </Card>
        </Grid>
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
                Ingest transforms
              </Typography>
              <Typography variant="h5">{pii.summary?.transformCount ?? 0}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {genticCompliancePage.categories.map((category) => (
          <Grid key={category.id} size={{ xs: 12, sm: 6 }}>
            <Card
              sx={{ cursor: 'pointer', '&:hover': { boxShadow: 3 } }}
              onClick={() => router.push(category.path)}
            >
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

      <Typography variant="body2" color="text.secondary" sx={{ mt: 3 }}>
        {genticCompliancePage.note}
      </Typography>
    </Box>
  );
}
