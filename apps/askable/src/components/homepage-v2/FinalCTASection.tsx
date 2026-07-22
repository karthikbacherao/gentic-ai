'use client';

import React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import BookFounderDemo from './BookFounderDemo';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';
import { reportLeadFormConversion } from '@/lib/utils/analytics';

export default function FinalCTASection() {
  const [email, setEmail] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [isError, setIsError] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setMessage('Please enter a valid work email.');
      setIsError(true);
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);
    try {
      const response = await fetch(askableHomepageV2Links.ctas.homepage.contactNextStep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to submit right now.');
      }
      reportLeadFormConversion();
      setMessage('Thanks. We will contact you shortly to take the next step.');
      setIsError(false);
      setEmail('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
      setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        py: { xs: 7, md: 9 },
        display: 'flex',
        alignItems: 'center',
        background:
          'linear-gradient(132deg, #6f88ff 0%, #6a5af9 42%, #8a4dff 74%, #b63cff 100%)',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3} alignItems="center" textAlign="center" sx={{ width: '100%' }}>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 850,
              color: 'white',
              lineHeight: 1.1,
              maxWidth: 980,
              pb: 2,
              fontSize: { xs: '2.1rem', sm: '2.65rem', md: '3.15rem' },
            }}
          >
            Ready to increase customer engagment with Voice AI?
          </Typography>
          <Box
            sx={{
              width: '100%',
              maxWidth: 720,
              pt: 0.4,
              p: { xs: 1.6, sm: 1.0 },
              borderRadius: 2.6,
              bgcolor: '#ffffff',
            }}
          >
            <BookFounderDemo />
          </Box>
          <Typography sx={{ pt: 3, color: 'rgba(255,255,255,0.92)', maxWidth: 860, fontSize: { xs: '1.12rem', md: '1.28rem' }, lineHeight: 1.6 }}>
            Contact us and be among the first to experience the future of customer engagement with Askable&apos;s
            intelligent voice AI.
          </Typography>

          <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%', maxWidth: 680 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25}>
              <TextField
                type="email"
                required
                fullWidth
                placeholder="Enter your work email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    borderRadius: 2,
                    bgcolor: alpha('#ffffff', 0.95),
                    '& fieldset': { borderColor: alpha('#ffffff', 0.65) },
                  },
                }}
              />
              <Button
                type="submit"
                variant="contained"
                disabled={loading || !email}
                sx={{
                  textTransform: 'none',
                  fontWeight: 800,
                  minWidth: 190,
                  borderRadius: 2,
                  bgcolor: '#ffffff',
                  color: '#4338ca',
                  '&:hover': { bgcolor: '#eef2ff' },
                  '&:disabled': { bgcolor: alpha('#ffffff', 0.5), color: alpha('#4338ca', 0.6) },
                }}
              >
                {loading ? <CircularProgress size={18} color="inherit" /> : 'Contact us'}
              </Button>
            </Stack>
            {message ? (
              <Alert severity={isError ? 'error' : 'success'} sx={{ mt: 1.25, textAlign: 'left' }}>
                {message}
              </Alert>
            ) : null}
          </Box>

        </Stack>
      </Container>
    </Box>
  );
}
