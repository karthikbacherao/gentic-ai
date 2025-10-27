'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Stack,
  Link,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { styled } from '@mui/material/styles';
import Image from 'next/image';

const FooterContainer = styled(Box)(({ theme }) => ({
  padding: '60px 0 40px',
  background: 'linear-gradient(180deg, #0f0f23 0%, #1a1a2e 100%)',
  borderTop: '1px solid rgba(255, 255, 255, 0.1)',
}));

const FooterLink = styled(Link)(({ theme }) => ({
  color: 'rgba(255, 255, 255, 0.7)',
  textDecoration: 'none',
  fontSize: '0.95rem',
  fontWeight: 400,
  transition: 'color 0.3s ease',
  '&:hover': {
    color: 'rgba(255, 255, 255, 0.9)',
    textDecoration: 'none',
  },
}));

const LogoContainer = styled(Box)(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: '12px',
  marginBottom: '16px',
}));

const footerLinks = {
  Product: [
    { label: 'Features', href: '#features' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'API', href: '#api' },
    { label: 'Integrations', href: '#integrations' },
  ],
  Company: [
    { label: 'About', href: '#about' },
    { label: 'Blog', href: '#blog' },
    { label: 'Careers', href: '#careers' },
    { label: 'Contact', href: '#contact' },
  ],
  Resources: [
    { label: 'Documentation', href: '#docs' },
    { label: 'Help Center', href: '#help' },
    { label: 'Community', href: '#community' },
    { label: 'Status', href: '#status' },
  ],
  Legal: [
    { label: 'Privacy Policy', href: '#privacy' },
    { label: 'Terms of Service', href: '#terms' },
    { label: 'Cookie Policy', href: '#cookies' },
    { label: 'GDPR', href: '#gdpr' },
  ],
};

export const FooterSection: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <FooterContainer>
      <Container maxWidth="lg">
        <Stack spacing={6}>
          {/* Main Footer Content */}
          <Stack
            direction={isMobile ? 'column' : 'row'}
            spacing={6}
            justifyContent="space-between"
            alignItems={isMobile ? 'center' : 'flex-start'}
          >
            {/* Logo and Description */}
            <Stack spacing={3} alignItems={isMobile ? 'center' : 'flex-start'} sx={{ maxWidth: 300 }}>
              <LogoContainer>
                <Box
                  sx={{
                    position: 'relative',
                    width: 40,
                    height: 40,
                  }}
                >
                  <Image
                    src="/gentic-logo.png"
                    alt="Gentic Logo"
                    fill
                    style={{
                      objectFit: 'contain',
                      filter: 'brightness(0) invert(1)',
                    }}
                  />
                </Box>
                <Typography
                  variant="h6"
                  fontWeight={700}
                  sx={{
                    color: 'white',
                    fontSize: '1.2rem',
                  }}
                >
                  Askable
                </Typography>
              </LogoContainer>
              
              <Typography
                variant="body2"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  lineHeight: 1.6,
                  textAlign: isMobile ? 'center' : 'left',
                }}
              >
                Give your website a voice with the most advanced Voice AI assistant. 
                Transform customer conversations and drive real business results.
              </Typography>
            </Stack>

            {/* Footer Links */}
            <Stack
              direction={isMobile ? 'column' : 'row'}
              spacing={isMobile ? 4 : 6}
              alignItems={isMobile ? 'center' : 'flex-start'}
            >
              {Object.entries(footerLinks).map(([category, links]) => (
                <Stack key={category} spacing={2} alignItems={isMobile ? 'center' : 'flex-start'}>
                  <Typography
                    variant="subtitle2"
                    fontWeight={600}
                    sx={{
                      color: 'white',
                      fontSize: '0.9rem',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                    }}
                  >
                    {category}
                  </Typography>
                  <Stack spacing={1}>
                    {links.map((link) => (
                      <FooterLink key={link.label} href={link.href}>
                        {link.label}
                      </FooterLink>
                    ))}
                  </Stack>
                </Stack>
              ))}
            </Stack>
          </Stack>

          {/* Bottom Bar */}
          <Box
            sx={{
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
              paddingTop: 4,
            }}
          >
            <Stack
              direction={isMobile ? 'column' : 'row'}
              spacing={2}
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography
                variant="body2"
                sx={{
                  color: 'rgba(255, 255, 255, 0.6)',
                  fontSize: '0.85rem',
                }}
              >
                © 2024 Askable by Gentic. All rights reserved.
              </Typography>
              
              <Stack
                direction="row"
                spacing={3}
                alignItems="center"
              >
                <FooterLink href="#twitter">
                  <Typography variant="body2">Twitter</Typography>
                </FooterLink>
                <FooterLink href="#linkedin">
                  <Typography variant="body2">LinkedIn</Typography>
                </FooterLink>
                <FooterLink href="#github">
                  <Typography variant="body2">GitHub</Typography>
                </FooterLink>
              </Stack>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </FooterContainer>
  );
};

export default FooterSection;
