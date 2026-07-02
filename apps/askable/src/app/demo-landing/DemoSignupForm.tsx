'use client';

import React, { useState, useRef } from 'react';
import {
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Stack,
  Snackbar,
} from '@mui/material';
import { reportLeadFormConversion } from '@/lib/utils/analytics';

const DEMO_SOURCE = 'demo-landing';

export default function DemoSignupForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = formRef.current;
    if (!form) return;
    const email = (form.elements.namedItem('email') as HTMLInputElement | null)?.value?.trim() ?? '';
    const firstName = (form.elements.namedItem('firstName') as HTMLInputElement | null)?.value?.trim() ?? '';
    const companyWebsite = (form.elements.namedItem('companyWebsite') as HTMLInputElement | null)?.value?.trim() ?? '';
    if (!email || !email.includes('@')) {
      setMessage('Please enter a valid email address.');
      setIsError(true);
      return;
    }
    setIsLoading(true);
    setMessage('');
    setIsError(false);
    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.toLowerCase(),
          firstName: firstName || undefined,
          companyWebsite: companyWebsite || undefined,
          source: DEMO_SOURCE,
          metadata: { page: 'demo-landing', requestedDemo: true },
        }),
      });
      const data = await response.json();
      if (response.ok) {
        reportLeadFormConversion();
        setMessage(data.message || 'Thanks! We’ll reach out to schedule your demo.');
        setIsError(false);
        form.reset();
      } else {
        setMessage(data.error || 'Something went wrong. Please try again.');
        setIsError(true);
      }
    } catch {
      setMessage('Network error. Please check your connection and try again.');
      setIsError(true);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Box
      component="form"
      ref={formRef}
      id="demo-cta-form"
      onSubmit={handleSubmit}
      sx={{ width: '100%' }}
    >
      <Stack spacing={2.5}>
        <TextField
          name="firstName"
          placeholder="Name"
          variant="outlined"
          defaultValue=""
          disabled={isLoading}
          fullWidth
          helperText="Your name"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              backgroundColor: 'rgba(255,255,255,0.95)',
            },
          }}
        />
        <TextField
          name="email"
          placeholder="Work email"
          type="email"
          required
          variant="outlined"
          defaultValue=""
          disabled={isLoading}
          fullWidth
          helperText="We'll use this to reach you"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              backgroundColor: 'rgba(255,255,255,0.95)',
            },
          }}
        />
        <TextField
          name="companyWebsite"
          placeholder="e.g. acme.com"
          variant="outlined"
          defaultValue=""
          disabled={isLoading}
          fullWidth
          helperText="Company or website (optional)"
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              backgroundColor: 'rgba(255,255,255,0.95)',
            },
          }}
        />
        <Button
          type="submit"
          variant="contained"
          size="large"
          disabled={isLoading}
          sx={{
            borderRadius: 2,
            py: 1.5,
            fontWeight: 600,
            textTransform: 'none',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            '&:hover': {
              background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
            },
          }}
        >
          {isLoading ? <CircularProgress size={24} color="inherit" /> : 'Request a Demo'}
        </Button>
        {message && (
          <Alert severity={isError ? 'error' : 'success'} sx={{ borderRadius: 2 }}>
            {message}
          </Alert>
        )}
      </Stack>
      <Snackbar
        open={isLoading}
        message="Submitting your request…"
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
        sx={{
          '& .MuiSnackbar-content': {
            borderRadius: 2,
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
          },
        }}
      />
    </Box>
  );
}
