'use client';

import * as React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  Divider,
  Link,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import Image from 'next/image';
import { OutlinedField } from '../forms/OutlinedField';

export type AuthFormCopy = {
  signInTitle: string;
  signUpTitle: string;
  signInSubtitle: string;
  signUpSubtitle: string;
  submitSignIn: string;
  submitSignUp: string;
  toggleToSignUp: string;
  toggleToSignIn: string;
  togglePromptSignIn: string;
  togglePromptSignUp: string;
  authFailedMessage: string;
  networkErrorMessage: string;
};

export type AuthFormIds = {
  form: string;
  name: string;
  email: string;
  password: string;
  submit: string;
  error: string;
  toggleMode: string;
  demoNote?: string;
};

export type AuthFormBranding = {
  headline: string;
  tagline: string;
  onboardingSteps: readonly string[];
  logoSrc?: string;
  logoAlt?: string;
};

export type AuthFormDemoCredentials = {
  title: string;
  email: string;
  password: string;
  hint?: string;
};

export type AuthFormProps = {
  copy: AuthFormCopy;
  formIds: AuthFormIds;
  branding: AuthFormBranding;
  demoCredentials?: AuthFormDemoCredentials;
  onAuthenticate: (input: {
    email: string;
    password: string;
    name?: string;
    mode: 'signin' | 'signup';
  }) => Promise<void>;
  onSuccess?: () => void;
};

export function AuthForm({
  copy,
  formIds,
  branding,
  demoCredentials,
  onAuthenticate,
  onSuccess,
}: AuthFormProps) {
  const [isLogin, setIsLogin] = React.useState(true);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      await onAuthenticate({
        email: email.trim(),
        password,
        name: isLogin ? undefined : name.trim(),
        mode: isLogin ? 'signin' : 'signup',
      });
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.networkErrorMessage);
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin((prev) => !prev);
    setError('');
  };

  const logoSrc = branding.logoSrc ?? '/gentic-logo.png';
  const logoAlt = branding.logoAlt ?? 'Gentic';

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'grey.50' }}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={4}
          sx={{ minHeight: '80vh', alignItems: 'center' }}
        >
          <Box sx={{ flex: 1, order: { xs: 2, md: 1 } }}>
            <Box sx={{ textAlign: { xs: 'center', md: 'left' } }}>
              <Box sx={{ mb: 4, display: 'flex', justifyContent: { xs: 'center', md: 'flex-start' } }}>
                <Image src={logoSrc} alt={logoAlt} width={120} height={40} priority />
              </Box>

              <Typography
                variant="h3"
                component="h1"
                gutterBottom
                sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}
              >
                {branding.headline}
              </Typography>

              <Typography variant="h5" color="text.secondary" sx={{ mb: 3, fontWeight: 400 }}>
                {branding.tagline}
              </Typography>

              <Stack spacing={2} sx={{ maxWidth: 500, mx: { xs: 'auto', md: 'unset' } }}>
                {branding.onboardingSteps.map((step, index) => (
                  <Box key={step} sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Box
                      sx={{
                        width: 24,
                        height: 24,
                        borderRadius: '50%',
                        bgcolor: 'primary.main',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: 'white',
                        fontSize: '14px',
                        fontWeight: 'bold',
                        flexShrink: 0,
                      }}
                    >
                      {index + 1}
                    </Box>
                    <Typography variant="body1">{step}</Typography>
                  </Box>
                ))}
              </Stack>
            </Box>
          </Box>

          <Box sx={{ flex: 1, width: '100%', order: { xs: 1, md: 2 } }}>
            <Card sx={{ width: '100%', maxWidth: 400, mx: 'auto' }}>
              <CardContent sx={{ p: 4 }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Typography variant="h4" component="h2" gutterBottom>
                    {isLogin ? copy.signInTitle : copy.signUpTitle}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {isLogin ? copy.signInSubtitle : copy.signUpSubtitle}
                  </Typography>
                </Box>

                {error ? (
                  <Alert id={formIds.error} severity="error" sx={{ mb: 2 }} role="alert">
                    {error}
                  </Alert>
                ) : null}

                <Box
                  component="form"
                  id={formIds.form}
                  onSubmit={handleSubmit}
                  noValidate
                  autoComplete="on"
                  aria-busy={loading}
                >
                  <Stack spacing={2.5}>
                    {!isLogin ? (
                      <OutlinedField
                        fullWidth
                        required
                        id={formIds.name}
                        name="name"
                        label="Full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        disabled={loading}
                      />
                    ) : null}

                    <OutlinedField
                      fullWidth
                      required
                      id={formIds.email}
                      name="email"
                      type="email"
                      label="Email address"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      inputMode="email"
                      disabled={loading}
                    />

                    <OutlinedField
                      fullWidth
                      required
                      id={formIds.password}
                      name="password"
                      type="password"
                      label="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      disabled={loading}
                    />

                    <Button
                      id={formIds.submit}
                      type="submit"
                      fullWidth
                      variant="contained"
                      size="large"
                      disabled={loading}
                      sx={{ py: 1.5, mt: 0.5 }}
                    >
                      {loading ? (
                        <CircularProgress size={24} sx={{ color: 'common.white' }} />
                      ) : isLogin ? (
                        copy.submitSignIn
                      ) : (
                        copy.submitSignUp
                      )}
                    </Button>
                  </Stack>
                </Box>

                <Divider sx={{ my: 3 }}>
                  <Typography variant="body2" color="text.secondary">
                    OR
                  </Typography>
                </Divider>

                <Box sx={{ textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    {isLogin ? copy.togglePromptSignIn : copy.togglePromptSignUp}
                    <Link
                      id={formIds.toggleMode}
                      component="button"
                      type="button"
                      variant="body2"
                      onClick={toggleMode}
                      sx={{ textDecoration: 'none' }}
                    >
                      {isLogin ? copy.toggleToSignUp : copy.toggleToSignIn}
                    </Link>
                  </Typography>
                </Box>

                {demoCredentials ? (
                  <Box
                    id={formIds.demoNote ?? 'auth-demo-note'}
                    sx={(theme) => ({
                      mt: 2,
                      px: 1.25,
                      py: 0.75,
                      borderRadius: 1,
                      textAlign: 'center',
                      bgcolor: alpha(theme.palette.info.main, 0.1),
                      border: `1px solid ${alpha(theme.palette.info.main, 0.22)}`,
                      color: theme.palette.info.dark,
                    })}
                  >
                    <Typography variant="caption" component="div" sx={{ fontWeight: 600, lineHeight: 1.4 }}>
                      {demoCredentials.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      component="div"
                      sx={{ fontFamily: 'monospace', lineHeight: 1.5, display: 'block' }}
                    >
                      {demoCredentials.email} / {demoCredentials.password}
                    </Typography>
                    {demoCredentials.hint ? (
                      <Typography variant="caption" component="div" sx={{ mt: 0.5, lineHeight: 1.4, opacity: 0.85 }}>
                        {demoCredentials.hint}
                      </Typography>
                    ) : null}
                  </Box>
                ) : null}
              </CardContent>
            </Card>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}

export default AuthForm;
