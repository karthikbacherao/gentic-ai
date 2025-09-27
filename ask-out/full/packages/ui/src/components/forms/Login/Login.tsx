'use client';
import React, { useState } from 'react';
import { 
  TextField, 
  Divider, 
  List, 
  ListItem, 
  Paper, 
  Button, 
  Container, 
  Typography,
  Box,
  BoxProps
} from '@mui/material';
import GitHubIcon from '@mui/icons-material/GitHub';
import GoogleIcon from '@mui/icons-material/Google';
import FacebookIcon from '@mui/icons-material/Facebook';
// import { signIn, signOut, useSession } from 'next-auth/react';
// import { useRouter } from 'next/navigation';
// import { useSearchParams } from 'next/navigation';
// import { useLoggly } from '@repo/lib/loggly/provider';
import { useProviders } from '@repo/ui/components/auth/providers';
import { Button as ActionButton } from '@repo/ui/components/common/Button';
import { LoginCustomizations } from './customizations';

export interface LoginProps {
  /**
   * The variant of the login form
   * @default 'standard'
   */
  variant?: 'standard' | 'compact' | 'elevated' | 'minimal';
  /**
   * Website name to display
   */
  websiteName?: string;
  /**
   * Whether to show email login
   * @default true
   */
  showEmailLogin?: boolean;
  /**
   * Whether to show social login
   * @default true
   */
  showSocialLogin?: boolean;
  /**
   * Whether to show divider between login methods
   * @default true
   */
  showDivider?: boolean;
  /**
   * Callback when login is successful
   */
  onLoginSuccess?: (provider: string, data?: any) => void;
  /**
   * Callback when login fails
   */
  onLoginError?: (error: string) => void;
  /**
   * Custom providers to show
   */
  customProviders?: Array<{
    id: string;
    name: string;
    icon?: React.ReactNode;
  }>;
  /**
   * Additional styles for the container
   */
  containerSx?: BoxProps['sx'];
}

const defaultProps = {
  variant: 'standard' as const,
  websiteName: 'Your Website',
  showEmailLogin: true,
  showSocialLogin: true,
  showDivider: true,
};

export const Login: React.FC<LoginProps> = (props) => {
  const {
    variant = defaultProps.variant,
    websiteName = defaultProps.websiteName,
    showEmailLogin = defaultProps.showEmailLogin,
    showSocialLogin = defaultProps.showSocialLogin,
    showDivider = defaultProps.showDivider,
    onLoginSuccess,
    onLoginError,
    customProviders,
    containerSx,
  } = props;

  const providers = useProviders();
  // const { data: session } = useSession();
  // const router = useRouter();
  // const searchParams = useSearchParams();
  // const logger = useLoggly();
  
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const customizations = LoginCustomizations[variant] || LoginCustomizations.common;

  if (!providers && !customProviders) {
    return <Typography>Loading...</Typography>;
  }

  const availableProviders = customProviders || Object.values(providers || {}).filter(
    (provider: any) => provider.name !== 'Email'
  );

  const getProviderIcon = (providerName: string) => {
    switch (providerName.toLowerCase()) {
      case 'google':
        return <GoogleIcon />;
      case 'github':
        return <GitHubIcon />;
      case 'facebook':
        return <FacebookIcon />;
      default:
        return null;
    }
  };

  const handleEmailSignIn = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!email) {
      const errorMsg = 'Please enter a valid email address.';
      setError(errorMsg);
      onLoginError?.(errorMsg);
      return;
    }

    setLoading(true);
    try {
      // await signIn('email', { email });
      setError('');
      setEmail('');
      onLoginSuccess?.('email', { email });
    } catch (err) {
      const errorMsg = 'Failed to sign in. Please try again.';
      setError(errorMsg);
      onLoginError?.(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: any) => {
    setLoading(true);
    try {
      // await signIn(provider.id, { redirectTo: '/dashboard' });
      onLoginSuccess?.(provider.id, { provider: provider.name });
    } catch (error) {
      const errorMsg = 'Sign in failed. Please try again.';
      onLoginError?.(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={containerSx}>
      <Paper elevation={customizations.paper.elevation} sx={customizations.paper}>
        <Typography component="h1" variant="h5" textAlign="center" sx={customizations.title}>
          Welcome to {websiteName}
        </Typography>

        {showSocialLogin && availableProviders.length > 0 && (
          <Container sx={customizations.socialContainer}>
            <List>
              {availableProviders.map((provider: any) => (
                <ListItem key={provider.name}>
                  <ActionButton
                    fullWidth
                    variant="contained"
                    loading={loading}
                    startIcon={getProviderIcon(provider.name)}
                    onClickHandler={() => handleSocialLogin(provider)}
                    sx={customizations.socialButton}
                    aria-label={`Sign in with ${provider.name}`}
                  >
                    Sign in with {provider.name}
                  </ActionButton>
                </ListItem>
              ))}
            </List>
          </Container>
        )}

        {showDivider && showEmailLogin && showSocialLogin && availableProviders.length > 0 && (
          <Divider variant="fullWidth" sx={customizations.divider}>
            Or
          </Divider>
        )}

        {showEmailLogin && (
          <Container sx={customizations.emailContainer}>
            <Typography variant="h6" gutterBottom sx={customizations.emailTitle}>
              Sign in with Email
            </Typography>
            <form onSubmit={handleEmailSignIn} noValidate>
              <TextField
                id="email"
                autoComplete="email"
                label="Email address"
                type="email"
                fullWidth
                required
                margin="normal"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={!!error}
                helperText={error || 'Enter your email to sign in'}
                aria-required="true"
                aria-describedby="email-helper-text"
                sx={customizations.emailField}
              />
              <ActionButton
                id="email-signin-btn"
                type="submit"
                variant="contained"
                color="primary"
                loading={loading}
                fullWidth
                onClickHandler={handleEmailSignIn}
                sx={customizations.emailButton}
                aria-label="Submit email for sign-in"
              >
                Sign in with Email
              </ActionButton>
            </form>
          </Container>
        )}
      </Paper>
    </Box>
  );
};

Login.defaultProps = defaultProps;

export default Login; 