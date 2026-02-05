'use client';

import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Alert,
  CircularProgress,
  Stack,
} from '@mui/material';

const DEMO_SOURCE = 'demo-landing';

export default function DemoSignupForm() {
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [companyWebsite, setCompanyWebsite] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
          email: email.trim().toLowerCase(),
          firstName: firstName.trim() || undefined,
          companyWebsite: companyWebsite.trim() || undefined,
          source: DEMO_SOURCE,
          metadata: { page: 'demo-landing', requestedDemo: true },
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setMessage(data.message || 'Thanks! We’ll reach out to schedule your demo.');
        setIsError(false);
        setEmail('');
        setFirstName('');
        setCompanyWebsite('');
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
    <Box component="form" onSubmit={handleSubmit} sx={{ width: '100%' }}>
      <Stack spacing={2.5}>
        <TextField
          label="Name"
          variant="outlined"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          disabled={isLoading}
          fullWidth
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              backgroundColor: 'rgba(255,255,255,0.95)',
            },
          }}
        />
        <TextField
          label="Work email"
          type="email"
          required
          variant="outlined"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          disabled={isLoading}
          fullWidth
          sx={{
            '& .MuiOutlinedInput-root': {
              borderRadius: 2,
              backgroundColor: 'rgba(255,255,255,0.95)',
            },
          }}
        />
        <TextField
          label="Company or website (optional)"
          variant="outlined"
          value={companyWebsite}
          onChange={(e) => setCompanyWebsite(e.target.value)}
          disabled={isLoading}
          fullWidth
          placeholder="e.g. acme.com"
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
          disabled={isLoading || !email}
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
    </Box>
  );
}
