'use client';

import React, { useState } from 'react';
import {
  Box,
  TextField,
  Button,
  Typography,
  Alert,
  CircularProgress,
  Stack,
} from '@mui/material';
import { styled } from '@mui/material/styles';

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
    <Box sx={{ width: '100%', maxWidth: 400 }}>
      <form onSubmit={handleSubmit}>
        <Stack spacing={3}>
          <Stack direction="row" spacing={2}>
            <StyledTextField
              fullWidth
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              required
              variant="outlined"
              sx={{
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
                minWidth: 140,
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
                <CircularProgress size={24} color="inherit" />
              ) : (
                'Join Waitlist'
              )}
            </StyledButton>
          </Stack>
          
          {message && (
            <Alert 
              severity={isError ? 'error' : 'success'}
              sx={{
                borderRadius: 2,
                backgroundColor: isError 
                  ? 'rgba(244, 67, 54, 0.1)' 
                  : 'rgba(76, 175, 80, 0.1)',
                color: isError ? '#d32f2f' : '#2e7d32',
                border: `1px solid ${isError ? '#ffcdd2' : '#c8e6c9'}`,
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
