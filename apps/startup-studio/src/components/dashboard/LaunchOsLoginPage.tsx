'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { dashboardIds, dashboardLoginPage } from '@/cms/dashboard';
import { resolveDemoTenantId, resolveDemoUserEmail } from '@/lib/constants';
import { DashboardThemeProvider } from '@/theme';
import { LabeledTextField } from './form/LabeledTextField';

export function LaunchOsLoginPage() {
  const searchParams = useSearchParams();
  const [tenantId, setTenantId] = React.useState(resolveDemoTenantId());
  const [email, setEmail] = React.useState(resolveDemoUserEmail());
  const [password, setPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    setReady(true);
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ tenantId, email, password }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(body?.error || dashboardLoginPage.errorFallback);
        return;
      }
      const nextPath = searchParams.get('next') || '/founder-fit';
      window.location.assign(nextPath.startsWith('/') ? nextPath : '/founder-fit');
    } catch {
      setError(dashboardLoginPage.errorFallback);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DashboardThemeProvider>
    <Box
      id={dashboardIds.login.page}
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        bgcolor: 'background.default',
        color: 'text.primary',
      }}
    >
      <Card variant="outlined" sx={{ width: '100%', maxWidth: 440, bgcolor: 'background.paper' }}>
        <CardContent>
          <Stack spacing={3} component="form" id={dashboardIds.login.form} onSubmit={handleSubmit}>
            <Stack spacing={1}>
              <Typography variant="h5">{dashboardLoginPage.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {dashboardLoginPage.subtitle}
              </Typography>
            </Stack>
            {error ? (
              <Alert id={dashboardIds.login.error} severity="error">
                {error}
              </Alert>
            ) : null}
            <LabeledTextField
              id={dashboardIds.login.tenant}
              name="tenantId"
              label={dashboardLoginPage.tenantLabel}
              value={tenantId}
              onChange={setTenantId}
              autoComplete="organization"
              required
            />
            <LabeledTextField
              id={dashboardIds.login.email}
              name="email"
              label={dashboardLoginPage.emailLabel}
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="username"
              required
            />
            <LabeledTextField
              id={dashboardIds.login.password}
              name="password"
              label={dashboardLoginPage.passwordLabel}
              type="password"
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              required
            />
            <Button
              id={dashboardIds.login.submit}
              type="submit"
              variant="contained"
              disabled={!ready || submitting}
            >
              {dashboardLoginPage.submitLabel}
            </Button>
            <Typography variant="caption" color="text.secondary">
              {dashboardLoginPage.demoHint}
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
    </DashboardThemeProvider>
  );
}
