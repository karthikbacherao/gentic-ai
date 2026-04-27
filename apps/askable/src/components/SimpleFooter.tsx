'use client';

import React from 'react';
import {
  Box,
  Container,
  Typography,
  Link,
  Grid,
  useTheme,
} from '@mui/material';
import {
  LinkedIn,
} from '@mui/icons-material';
import { askableHomepageV3Footer } from '@/cms/askable-homepage-v3';

export default function SimpleFooter() {
  const theme = useTheme();
  const currentYear = new Date().getFullYear();

  return (
    <Box
      sx={{
        py: 4,
        background: 'linear-gradient(135deg, #1a202c 0%, #2d3748 100%)',
        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
      }}
    >
      <Container maxWidth="lg">
        <Grid container spacing={4} alignItems="center">
          <Grid size={{ xs: 12, md: 6 }}>
            <Box>
              <Typography
                variant="body2"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                }}
              >
                © {currentYear} Askable by Gentic AI. All rights reserved.
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  display: 'block',
                  mt: 0.6,
                  color: 'rgba(255, 255, 255, 0.55)',
                }}
              >
                Last updated: {new Date(askableHomepageV3Footer.lastUpdated).toLocaleString()}
              </Typography>
            </Box>
          </Grid>
          
          <Grid size={{ xs: 12, md: 6 }}>
            <Box
              sx={{
                display: 'flex',
                justifyContent: { xs: 'flex-start', md: 'flex-end' },
                gap: 3,
                flexWrap: 'wrap',
              }}
            >
              <Link
                href="https://gentic.in"
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  '&:hover': {
                    color: 'white',
                    textDecoration: 'underline',
                  },
                  transition: 'color 0.3s ease',
                }}
              >
                Gentic AI
              </Link>
              
              <Link
                href="https://gentic.in/privacy"
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  '&:hover': {
                    color: 'white',
                    textDecoration: 'underline',
                  },
                  transition: 'color 0.3s ease',
                }}
              >
                Privacy Policy
              </Link>
              
              <Link
                href="https://gentic.in/terms"
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  '&:hover': {
                    color: 'white',
                    textDecoration: 'underline',
                  },
                  transition: 'color 0.3s ease',
                }}
              >
                Terms of Service
              </Link>
              
              <Link
                href="https://www.linkedin.com/company/105597897/"
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  color: 'rgba(255, 255, 255, 0.7)',
                  textDecoration: 'none',
                  fontSize: '0.875rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0.5,
                  '&:hover': {
                    color: 'white',
                    textDecoration: 'underline',
                  },
                  transition: 'color 0.3s ease',
                }}
              >
                <LinkedIn sx={{ fontSize: '1rem' }} />
                LinkedIn
              </Link>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
