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
import { styled } from '@mui/material/styles';
import { reportLeadFormConversion } from '@/lib/utils/analytics';

const StyledTextField = styled(TextField)(({ theme }) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
    },
    '&.Mui-focused': {
      backgroundColor: 'rgba(255, 255, 255, 1)',
    },
  },
}));

const StyledButton = styled(Button)(({ theme }) => ({
  borderRadius: 12,
  padding: '12px 32px',
  fontSize: '1.1rem',
  fontWeight: 600,
  textTransform: 'none',
  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.1)',
  '&:hover': {
    boxShadow: '0 6px 25px rgba(0, 0, 0, 0.15)',
    transform: 'translateY(-2px)',
  },
  transition: 'all 0.3s ease',
}));

interface WaitlistFormProps {
  onSuccess?: (message: string) => void;
  onError?: (error: string) => void;
}

export const WaitlistForm: React.FC<WaitlistFormProps> = ({
  onSuccess,
  onError,
}) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [isError, setIsError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email || !email.includes('@')) {
      setMessage('Please enter a valid email address');
      setIsError(true);
      return;
    }

    setIsLoading(true);
    setMessage('');
    setIsError(false);

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        reportLeadFormConversion();
        setMessage(data.message || 'Successfully joined the waitlist!');
        setIsError(false);
        setEmail('');
        onSuccess?.(data.message);
      } else {
        setMessage(data.error || 'Something went wrong. Please try again.');
        setIsError(true);
        onError?.(data.error);
      }
    } catch (error) {
      const errorMessage = 'Network error. Please check your connection and try again.';
      setMessage(errorMessage);
      setIsError(true);
      onError?.(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      <form onSubmit={handleSubmit}>
        <Stack spacing={3}>
          <Stack direction="row" spacing={{ xs: 1, sm: 2 }} sx={{ width: '100%' }}>
            <StyledTextField
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              required
              variant="outlined"
              sx={{
                flex: '1 1 0',
                minWidth: 0,
                '& .MuiOutlinedInput-input': {
                  padding: '16px 20px',
                  fontSize: '1rem',
                },
              }}
            />
            <StyledButton
              type="submit"
              variant="contained"
              disabled={isLoading || !email}
              sx={{
                flex: '0 0 auto',
                minWidth: 120,
                maxWidth: 140,
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%)',
                },
                '&:disabled': {
                  background: 'rgba(0, 0, 0, 0.12)',
                },
              }}
            >
              {isLoading ? (
                <CircularProgress size={20} color="inherit" />
              ) : (
                'Join'
              )}
            </StyledButton>
          </Stack>
          
          {message && (
            <Alert 
              severity={isError ? 'error' : 'success'}
              sx={{
                borderRadius: 2,
                backgroundColor: isError 
                  ? 'rgba(244, 67, 54, 0.95)' 
                  : 'rgba(200, 255, 200, 0.95)',
                color: isError ? '#ffffff' : '#1a5a1a',
                border: `2px solid ${isError ? '#d32f2f' : '#c8ffc8'}`,
                backdropFilter: 'blur(10px)',
                boxShadow: '0 4px 20px rgba(0, 0, 0, 0.3)',
                fontWeight: 600,
                fontSize: '0.95rem',
                '& .MuiAlert-icon': {
                  color: isError ? '#ffffff' : '#1a5a1a',
                },
              }}
            >
              {message}
            </Alert>
          )}
        </Stack>
      </form>
    </Box>
  );
};

export default WaitlistForm;
