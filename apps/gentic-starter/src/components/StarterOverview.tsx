'use client';

import * as React from 'react';
import { Button, Card, CardContent, Grid, Stack, Typography } from '@mui/material';
import { OnboardingStepCard, PageHeader, StatCard } from '@/components/ui';
import { starterIds, starterOverviewPage } from '@/cms/starter';

type HealthPayload = {
  status: string;
  version?: string;
};

export default function StarterOverview() {
  const [health, setHealth] = React.useState<HealthPayload | null>(null);
  const [healthError, setHealthError] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then(async (response) => {
        if (!response.ok) throw new Error('health failed');
        return (await response.json()) as HealthPayload;
      })
      .then((payload) => {
        if (!cancelled) setHealth(payload);
      })
      .catch(() => {
        if (!cancelled) setHealthError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const healthLabel = healthError
    ? starterOverviewPage.healthCard.unhealthy
    : health
      ? starterOverviewPage.healthCard.healthy
      : starterOverviewPage.healthCard.loading;

  return (
    <Stack id={starterIds.overview.page} spacing={3}>
      <PageHeader title={starterOverviewPage.title} subtitle={starterOverviewPage.subtitle} />
      <Typography id={starterIds.overview.title} variant="body1" color="text.secondary">
        {starterOverviewPage.intro}
      </Typography>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 4 }}>
          <div id={starterIds.overview.healthStatus}>
            <StatCard
              title={starterOverviewPage.healthCard.title}
              value={healthLabel}
              interval={health?.version ? `v${health.version}` : 'API'}
              trend={healthError ? 'down' : 'up'}
            />
          </div>
        </Grid>
      </Grid>
      <Grid container spacing={2}>
        {starterOverviewPage.steps.map((step) => (
          <Grid key={step.stepNumber} size={{ xs: 12, md: 4 }}>
            <OnboardingStepCard
              stepNumber={step.stepNumber}
              title={step.title}
              description={step.description}
              ctaComponent={
                step.stepNumber === '3' ? (
                  <Button href="/items" variant="contained">
                    Open items
                  </Button>
                ) : undefined
              }
            />
          </Grid>
        ))}
      </Grid>
      <Card variant="outlined">
        <CardContent>
          <Typography variant="subtitle2" color="text.secondary">
            Cloud Agents
          </Typography>
          <Typography variant="body2">
            Tasks must follow AGENTS.md: design docs for major features, CMS for copy, tenant-scoped data, and tests at
            unit, integration, and e2e layers.
          </Typography>
        </CardContent>
      </Card>
    </Stack>
  );
}
