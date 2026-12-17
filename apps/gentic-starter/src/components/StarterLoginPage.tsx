'use client';

import * as React from 'react';
import { useSearchParams } from 'next/navigation';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Image from 'next/image';
import { starterIds, starterLoginPage } from '@/cms/starter';
import { resolvePostLoginPath } from '@/lib/auth/post-login-path';
import {
  formatDemoLoginHint,
  resolveDemoTenantId,
  resolveDemoUserEmail,
} from '@/lib/constants';
import { ColorSchemeControls } from '@/components/ui';

export default function StarterLoginPage() {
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
        setError(body?.error || starterLoginPage.errorFallback);
        return;
      }
      window.location.assign(resolvePostLoginPath(searchParams.get('next')));
    } catch {
      setError(starterLoginPage.errorFallback);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box
      id={starterIds.login.page}
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        position: 'relative',
      }}
    >
      <Box
        id={starterIds.login.colorSchemeToggle}
        sx={{ position: 'absolute', top: 16, right: 16 }}
      >
        <ColorSchemeControls />
      </Box>
      <Card variant="outlined" sx={{ width: '100%', maxWidth: 440 }}>
        <CardContent>
          <Stack spacing={3} component="form" id={starterIds.login.form} onSubmit={handleSubmit}>
            <Stack spacing={1} alignItems="flex-start">
              <Image src="/gentic-logo.png" alt="Gentic" width={120} height={36} style={{ objectFit: 'contain' }} />
              <Typography variant="h5">{starterLoginPage.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {starterLoginPage.subtitle}
              </Typography>
            </Stack>
            {error ? (
              <Alert id={starterIds.login.error} severity="error">
                {error}
              </Alert>
            ) : null}
            <TextField
              id={starterIds.login.tenant}
              name="tenantId"
              label={starterLoginPage.tenantLabel}
              value={tenantId}
              onChange={(event) => setTenantId(event.target.value)}
              autoComplete="organization"
              required
              fullWidth
            />
            <TextField
              id={starterIds.login.email}
              name="email"
              label={starterLoginPage.emailLabel}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
              fullWidth
            />
            <TextField
              id={starterIds.login.password}
              name="password"
              label={starterLoginPage.passwordLabel}
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
              fullWidth
            />
            <Button id={starterIds.login.submit} type="submit" variant="contained" disabled={!ready || submitting}>
              {starterLoginPage.submitLabel}
            </Button>
            <Typography variant="caption" color="text.secondary">
              {formatDemoLoginHint()}
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
