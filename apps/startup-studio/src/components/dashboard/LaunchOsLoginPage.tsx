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
import { reportSignupConversion } from '@/lib/analytics/ads-conversions';
import { resolveAppTenantId } from '@/lib/constants';
import { DashboardThemeProvider } from '@/theme';
import { LabeledTextField } from './form/LabeledTextField';

type AuthMode = 'signin' | 'signup';

export function LaunchOsLoginPage() {
  const searchParams = useSearchParams();
  const initialMode: AuthMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const initialEmail = (searchParams.get('email') || '').trim();
  const [mode, setMode] = React.useState<AuthMode>(initialMode);
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState(initialEmail);
  const [password, setPassword] = React.useState('');
  const [confirmPassword, setConfirmPassword] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const switchMode = React.useCallback((next: AuthMode) => {
    setMode(next);
    setError(null);
    setPassword('');
    setConfirmPassword('');
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    if (mode === 'signup' && password !== confirmPassword) {
      setError(dashboardLoginPage.passwordMismatchError);
      setSubmitting(false);
      return;
    }

    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/login';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({
          tenantId: resolveAppTenantId(),
          email,
          password,
          ...(mode === 'signup' && name.trim() ? { name: name.trim() } : {}),
        }),
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(
          body?.error ||
            (mode === 'signup'
              ? dashboardLoginPage.signupErrorFallback
              : dashboardLoginPage.errorFallback),
        );
        return;
      }
      const nextPath = searchParams.get('next') || '/founder-fit';
      const safeNext = nextPath.startsWith('/') ? nextPath : '/founder-fit';
      if (mode === 'signup') {
        reportSignupConversion({ email_domain: email.split('@')[1] ?? null }, () => {
          window.location.assign(safeNext);
        });
        // Fallback if Ads callback never fires (blocked cookies / missing gtag).
        window.setTimeout(() => window.location.assign(safeNext), 1500);
        return;
      }
      window.location.assign(safeNext);
    } catch {
      setError(
        mode === 'signup'
          ? dashboardLoginPage.signupErrorFallback
          : dashboardLoginPage.errorFallback,
      );
    } finally {
      setSubmitting(false);
    }
  }

  const title =
    mode === 'signup' ? dashboardLoginPage.titleSignUp : dashboardLoginPage.titleSignIn;
  const subtitle =
    mode === 'signup' ? dashboardLoginPage.subtitleSignUp : dashboardLoginPage.subtitleSignIn;
  const submitLabel =
    mode === 'signup'
      ? dashboardLoginPage.submitSignUpLabel
      : dashboardLoginPage.submitSignInLabel;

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
            <Stack spacing={3}>
              <Stack spacing={1}>
                <Typography variant="h5">{title}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {subtitle}
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1}>
                <Button
                  id={dashboardIds.login.modeSignIn}
                  type="button"
                  fullWidth
                  variant={mode === 'signin' ? 'contained' : 'outlined'}
                  onClick={() => switchMode('signin')}
                >
                  {dashboardLoginPage.modeSignInLabel}
                </Button>
                <Button
                  id={dashboardIds.login.modeSignUp}
                  type="button"
                  fullWidth
                  variant={mode === 'signup' ? 'contained' : 'outlined'}
                  onClick={() => switchMode('signup')}
                >
                  {dashboardLoginPage.modeSignUpLabel}
                </Button>
              </Stack>

              <Stack
                spacing={3}
                component="form"
                id={dashboardIds.login.form}
                onSubmit={handleSubmit}
              >
                {error ? (
                  <Alert id={dashboardIds.login.error} severity="error">
                    {error}
                  </Alert>
                ) : null}

                {mode === 'signup' ? (
                  <LabeledTextField
                    id={dashboardIds.login.name}
                    name="name"
                    label={dashboardLoginPage.nameLabel}
                    presentation="question"
                    value={name}
                    onChange={setName}
                    autoComplete="name"
                  />
                ) : null}

                <LabeledTextField
                  id={dashboardIds.login.email}
                  name="email"
                  label={dashboardLoginPage.emailLabel}
                  presentation="question"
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
                  presentation="question"
                  type="password"
                  value={password}
                  onChange={setPassword}
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  required
                />
                {mode === 'signup' ? (
                  <LabeledTextField
                    id={dashboardIds.login.confirmPassword}
                    name="confirmPassword"
                    label={dashboardLoginPage.confirmPasswordLabel}
                    presentation="question"
                    type="password"
                    value={confirmPassword}
                    onChange={setConfirmPassword}
                    autoComplete="new-password"
                    required
                  />
                ) : null}

                <Button
                  id={dashboardIds.login.submit}
                  type="submit"
                  variant="contained"
                  disabled={submitting}
                >
                  {submitLabel}
                </Button>
              </Stack>

              <Button
                id={dashboardIds.login.switchMode}
                type="button"
                variant="text"
                onClick={() => switchMode(mode === 'signup' ? 'signin' : 'signup')}
              >
                {mode === 'signup'
                  ? dashboardLoginPage.switchToSignIn
                  : dashboardLoginPage.switchToSignUp}
              </Button>
            </Stack>
          </CardContent>
        </Card>
      </Box>
    </DashboardThemeProvider>
  );
}
