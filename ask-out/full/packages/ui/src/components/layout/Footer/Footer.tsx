'use client';
import React from 'react';
import { Typography, Box, Container, BoxProps } from '@mui/material';
import Link from 'next/link';
import { useTheme } from '@mui/material/styles';
import { FooterCustomizations } from './customizations';

export interface FooterProps extends Omit<BoxProps, 'component'> {
  /**
   * The variant of the footer
   * @default 'classic'
   */
  variant?: 'classic' | 'transparent' | 'modern';
  /**
   * Website name to display
   */
  websiteName?: string;
  /**
   * Website URL
   */
  websiteUrl?: string;
  /**
   * Logo sub text
   */
  logoSubText?: string;
  /**
   * LinkedIn URL
   */
  linkedInUrl?: string;
  /**
   * Whether to show privacy and terms links
   * @default true
   */
  showLegalLinks?: boolean;
  /**
   * Custom content to render in the footer
   */
  children?: React.ReactNode;
}

const defaultProps = {
  variant: 'classic' as const,
  websiteName: 'Your Company',
  websiteUrl: '/',
  logoSubText: 'Powered by Gentic',
  linkedInUrl: 'https://www.linkedin.com/company/105597897/',
  showLegalLinks: true,
};

export const Footer: React.FC<FooterProps> = (props) => {
  const {
    variant = defaultProps.variant,
    websiteName = defaultProps.websiteName,
    websiteUrl = defaultProps.websiteUrl,
    logoSubText = defaultProps.logoSubText,
    linkedInUrl = defaultProps.linkedInUrl,
    showLegalLinks = defaultProps.showLegalLinks,
    children,
    sx,
    ...otherProps
  } = props;

  const theme = useTheme();
  const customizations = FooterCustomizations[variant] || FooterCustomizations.common;

  return (
    <footer>
      <Box
        component="div"
        sx={{
          p: 0.5,
          background: customizations.background,
          boxShadow: customizations.boxShadow,
          zIndex: 10000,
          ...sx,
        }}
        {...otherProps}
      >
        <Container maxWidth="lg" suppressHydrationWarning>
          {children || (
            <Typography 
              variant="body2" 
              color="textSecondary" 
              align="center" 
              suppressHydrationWarning
              sx={customizations.typography}
            >
              {'© '}
              <Link color="inherit" href={`${websiteUrl}/#`}>
                {websiteName}
              </Link>{' '}
              <Link color="inherit" href="https://gentic.in">
                {logoSubText}
              </Link>{' '}
              {new Date().getFullYear()}
              {showLegalLinks && (
                <>
                  {'. '}
                  <Link href={`${websiteUrl}/privacy`} color="inherit" aria-label="Privacy Policy">
                    Privacy
                  </Link>{' '}
                  |{' '}
                  <Link href={`${websiteUrl}/terms`} color="inherit" aria-label="Terms">
                    Terms
                  </Link>{' '}
                  |{' '}
                  <Link href={linkedInUrl} color="inherit" aria-label="LinkedIn Url">
                    Follow Us
                  </Link>
                </>
              )}
            </Typography>
          )}
        </Container>
      </Box>
    </footer>
  );
};

Footer.defaultProps = defaultProps;

export default Footer; 