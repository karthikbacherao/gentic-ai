'use client';

import React, { useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Button,
  TextField,
  Grid,
  Alert,
  Snackbar,
  MenuItem,
  useTheme,
} from '@mui/material';
import {
  Send,
} from '@mui/icons-material';
import { reportLeadFormConversion } from '@/lib/utils/analytics';

export default function FinalCTA() {
  const theme = useTheme();
  const [formData, setFormData] = useState({
    firstName: '',
    email: '',
    companyWebsite: '',
    challenge: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' });

  const challenges = [
    'Cart Abandonment',
    'High Returns',
    'Low Conversion',
    'High Support Costs',
    'Other',
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email,
          firstName: formData.firstName,
          companyWebsite: formData.companyWebsite,
          challenge: formData.challenge,
          source: 'ecommerce-landing',
        }),
      });

      const data = await response.json();

      if (response.ok) {
        reportLeadFormConversion();
        setSnackbar({
          open: true,
          message: 'Successfully booked your demo! We\'ll be in touch soon.',
          severity: 'success'
        });
        setFormData({
          firstName: '',
          email: '',
          companyWebsite: '',
          challenge: '',
        });
      } else {
        throw new Error(data.error || 'Failed to book demo');
      }
    } catch (error) {
      setSnackbar({
        open: true,
        message: 'Something went wrong. Please try again.',
        severity: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCloseSnackbar = () => {
    setSnackbar({ ...snackbar, open: false });
  };

  return (
    <>
      <Box
        id="demo-form"
        sx={{
          py: { xs: 8, md: 12 },
          background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)',
        }}
      >
        <Container maxWidth="md">
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <Typography
              variant="h2"
              sx={{
                fontSize: { xs: '2rem', md: '3rem' },
                fontWeight: 700,
                color: '#1a202c',
                mb: 3,
              }}
            >
              🚀 Your 70% Abandonment Rate is a Choice.
            </Typography>
            <Typography
              variant="h5"
              sx={{
                color: '#667eea',
                fontWeight: 600,
                mb: 2,
              }}
            >
              Choose to fix it.
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: '#4a5568',
                maxWidth: 600,
                mx: 'auto',
                lineHeight: 1.6,
                mb: 4,
              }}
            >
              Stop losing customers to confusion, friction, and poor support. Deploy an AI agent that acts like your best salesperson and support expert, 24/7/365.
            </Typography>
            <Typography
              variant="body1"
              sx={{
                color: '#4a5568',
                maxWidth: 600,
                mx: 'auto',
                lineHeight: 1.6,
                mb: 4,
              }}
            >
              See Askable in action on a live E-commerce demo. We'll show you how it handles your toughest product questions and turns browsers into buyers.
            </Typography>
          </Box>

          <Box
            component="form"
            onSubmit={handleSubmit}
            sx={{
              maxWidth: 600,
              mx: 'auto',
              p: 4,
              borderRadius: 3,
              background: 'white',
              boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
            }}
          >
            <Grid container spacing={3}>
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  name="firstName"
                  label="First Name"
                  value={formData.firstName}
                  onChange={handleChange}
                  required
                  variant="outlined"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      '&:hover fieldset': {
                        borderColor: '#667eea',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#667eea',
                      },
                    },
                  }}
                />
              </Grid>
              
              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  type="email"
                  name="email"
                  label="Work Email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  variant="outlined"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      '&:hover fieldset': {
                        borderColor: '#667eea',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#667eea',
                      },
                    },
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  name="companyWebsite"
                  label="Company Website"
                  value={formData.companyWebsite}
                  onChange={handleChange}
                  required
                  variant="outlined"
                  placeholder="https://yourstore.com"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      '&:hover fieldset': {
                        borderColor: '#667eea',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#667eea',
                      },
                    },
                  }}
                />
              </Grid>

              <Grid size={{ xs: 12 }}>
                <TextField
                  fullWidth
                  select
                  name="challenge"
                  label="My Biggest Challenge Is:"
                  value={formData.challenge}
                  onChange={handleChange}
                  required
                  variant="outlined"
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      borderRadius: 2,
                      '&:hover fieldset': {
                        borderColor: '#667eea',
                      },
                      '&.Mui-focused fieldset': {
                        borderColor: '#667eea',
                      },
                    },
                  }}
                >
                  {challenges.map((option) => (
                    <MenuItem key={option} value={option}>
                      {option}
                    </MenuItem>
                  ))}
                </TextField>
              </Grid>
              
              <Grid size={{ xs: 12 }}>
                <Button
                  type="submit"
                  fullWidth
                  variant="contained"
                  size="large"
                  disabled={isLoading || !formData.email || !formData.firstName || !formData.companyWebsite || !formData.challenge}
                  startIcon={<Send />}
                  sx={{
                    background: 'linear-gradient(45deg, #667eea, #764ba2)',
                    color: 'white',
                    py: 1.5,
                    fontSize: '1.1rem',
                    fontWeight: 600,
                    borderRadius: 2,
                    boxShadow: '0 8px 32px rgba(102, 126, 234, 0.3)',
                    '&:hover': {
                      background: 'linear-gradient(45deg, #5a67d8, #6b46c1)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 12px 40px rgba(102, 126, 234, 0.4)',
                    },
                    '&:disabled': {
                      background: '#e2e8f0',
                      color: '#a0aec0',
                    },
                    transition: 'all 0.3s ease',
                  }}
                >
                  {isLoading ? 'Booking...' : 'Book My 15-Minute Demo'}
                </Button>
              </Grid>
            </Grid>
          </Box>
        </Container>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={handleCloseSnackbar}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}

