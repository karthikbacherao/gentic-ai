"use client";

import React from 'react';
import {
  Box,
  Container,
  TextField,
  Button,
  Typography,
  Paper,
  Stack,
  Alert,
  CircularProgress,
} from '@mui/material';

export default function ExotelTestCallPage() {
  const [phoneNumber, setPhoneNumber] = React.useState<string>('');
  const [task, setTask] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [response, setResponse] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async () => {
    if (!phoneNumber.trim()) {
      setError('Phone number is required');
      return;
    }

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch('/api/exotel/create-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber: phoneNumber.trim(),
          task: task.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Error: ${res.status} ${res.statusText}`);
        setResponse(data);
      } else {
        setResponse(data);
        setError(null);
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to create call');
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Exotel Call Test Page
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Use this page to test creating outbound calls via Exotel API. Enter a phone number
              and optionally a task/context for the call.
            </Typography>
          </Box>

          <TextField
            label="Phone Number"
            fullWidth
            required
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="e.g. 9876543210 or +919876543210"
            helperText="Phone number in E.164 format or with STD code for landlines"
            disabled={loading}
          />

          <TextField
            label="Task (Optional)"
            fullWidth
            multiline
            rows={3}
            value={task}
            onChange={(e) => setTask(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter task or context for the call..."
            helperText="This will be passed as CustomField to the Exotel applet"
            disabled={loading}
          />

          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmit}
            disabled={loading || !phoneNumber.trim()}
            fullWidth
            sx={{ py: 1.5 }}
          >
            {loading ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Creating Call...
              </>
            ) : (
              'Create Call'
            )}
          </Button>

          {error && (
            <Alert severity="error">
              <Typography variant="body2" fontWeight="bold">
                Error
              </Typography>
              <Typography variant="body2">{error}</Typography>
              {response && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap' }}>
                    {JSON.stringify(response, null, 2)}
                  </Typography>
                </Box>
              )}
            </Alert>
          )}

          {response && !error && (
            <Alert severity="success">
              <Typography variant="body2" fontWeight="bold">
                Call Created Successfully
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Call SID:</strong> {response.call?.Sid || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Status:</strong> {response.call?.Status || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>From:</strong> {response.call?.From || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>To:</strong> {response.call?.To || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Date Created:</strong> {response.call?.DateCreated || 'N/A'}
                </Typography>
                <Box sx={{ mt: 2 }}>
                  <Typography variant="caption" component="pre" sx={{ whiteSpace: 'pre-wrap', fontSize: '0.75rem' }}>
                    {JSON.stringify(response, null, 2)}
                  </Typography>
                </Box>
              </Box>
            </Alert>
          )}

          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Note:</strong> Make sure the following environment variables are set:
              <br />
              • EXOTEL_API_KEY
              <br />
              • EXOTEL_API_TOKEN
              <br />
              • EXOTEL_ACCOUNT_SID
              <br />
              • EXOTEL_CALLER_ID (ExoPhone number)
              <br />
              • EXOTEL_APPLET_ID (Applet/app ID)
              <br />
              • EXOTEL_SUBDOMAIN (optional, defaults to api.in.exotel.com)
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
}

