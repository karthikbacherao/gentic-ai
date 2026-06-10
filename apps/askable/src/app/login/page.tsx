"use client";

import * as React from 'react';
import {
  Box,
  Container,
  Typography,
  TextField,
  Button,
  Card,
  CardContent,
  Stack,
  Alert,
  CircularProgress,
  Divider,
  Link,
} from '@mui/material';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

const outlinedFieldSx = {
  '& .MuiInputLabel-root': {
    backgroundColor: 'background.paper',
    px: 0.5,
  },
};

export default function LoginPage() {
  const [isLogin, setIsLogin] = React.useState(true);
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [name, setName] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');
  const router = useRouter();
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const success = await login(email.trim(), password, isLogin ? undefined : name.trim());

      if (success) {
        router.push('/askable');
      } else {
        setError('Authentication failed. Please check your credentials.');
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin((prev) => !prev);
    setError('');
  };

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
                {/* @ts-ignore */}
                <Image src="/gentic-logo.png" alt="Gentic Logo" width={120} height={40} priority />
              </Box>

              <Typography variant="h3" component="h1" gutterBottom sx={{ fontWeight: 700, color: 'primary.main', mb: 2 }}>
                Welcome to Askable
              </Typography>

              <Typography variant="h5" color="text.secondary" sx={{ mb: 3, fontWeight: 400 }}>
                Build AI agents for your website in minutes
              </Typography>

              <Stack spacing={2} sx={{ maxWidth: 500, mx: { xs: 'auto', md: 'unset' } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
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
                    }}
                  >
                    1
                  </Box>
                  <Typography variant="body1">Connect your website and knowledge sources</Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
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
                    }}
                  >
                    2
                  </Box>
                  <Typography variant="body1">Create and customize your AI agent</Typography>
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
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
                    }}
                  >
                    3
                  </Box>
                  <Typography variant="body1">Deploy and start engaging with visitors</Typography>
                </Box>
              </Stack>
            </Box>
          </Box>

          <Box sx={{ flex: 1, width: '100%', order: { xs: 1, md: 2 } }}>
            <Card sx={{ width: '100%', maxWidth: 400, mx: 'auto' }}>
              <CardContent sx={{ p: 4 }}>
                <Box sx={{ textAlign: 'center', mb: 3 }}>
                  <Typography variant="h4" component="h2" gutterBottom>
                    {isLogin ? 'Sign In' : 'Create Account'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {isLogin ? 'Welcome back! Please sign in to your account.' : 'Get started with your free account today.'}
                  </Typography>
                </Box>

                {error && (
                  <Alert severity="error" sx={{ mb: 2 }}>
                    {error}
                  </Alert>
                )}

                <Box
                  component="form"
                  onSubmit={handleSubmit}
                  noValidate
                  autoComplete="on"
                >
                  <Stack spacing={2.5}>
                    {!isLogin && (
                      <TextField
                        fullWidth
                        required
                        id="signup-name"
                        name="name"
                        label="Full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        autoComplete="name"
                        variant="outlined"
                        disabled={loading}
                        sx={outlinedFieldSx}
                        InputLabelProps={{ shrink: true }}
                      />
                    )}

                    <TextField
                      fullWidth
                      required
                      id="login-email"
                      name="email"
                      type="email"
                      label="Email address"
                      placeholder="you@company.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      inputMode="email"
                      variant="outlined"
                      disabled={loading}
                      sx={outlinedFieldSx}
                      InputLabelProps={{ shrink: true }}
                    />

                    <TextField
                      fullWidth
                      required
                      id="login-password"
                      name="password"
                      type="password"
                      label="Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      variant="outlined"
                      disabled={loading}
                      sx={outlinedFieldSx}
                      InputLabelProps={{ shrink: true }}
                    />

                    <Button
                      type="submit"
                      fullWidth
                      variant="contained"
                      size="large"
                      disabled={loading}
                      sx={{ py: 1.5, mt: 0.5 }}
                    >
                      {loading ? (
                        <CircularProgress size={24} color="inherit" />
                      ) : isLogin ? (
                        'Sign in'
                      ) : (
                        'Create account'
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
                    {isLogin ? "Don't have an account? " : 'Already have an account? '}
                    <Link
                      component="button"
                      type="button"
                      variant="body2"
                      onClick={toggleMode}
                      sx={{ textDecoration: 'none' }}
                    >
                      {isLogin ? 'Sign up' : 'Sign in'}
                    </Link>
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}
