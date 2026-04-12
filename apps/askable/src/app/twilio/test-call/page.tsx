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

export default function TwilioTestCallPage() {
  const [phoneNumber, setPhoneNumber] = React.useState<string>('');
  const [pin, setPin] = React.useState<string>('');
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
      const res = await fetch('/api/twilio/create-call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber: phoneNumber.trim(),
          pin: pin.trim() || undefined,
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

  const call = response?.call;

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Twilio Call Test Page
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Use this page to test outbound Twilio calls and route media to Askable websocket.
            </Typography>
          </Box>

          <TextField
            label="Phone Number"
            fullWidth
            required
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="e.g. +919876543210"
            disabled={loading}
          />

          <TextField
            label="Conference PIN (Optional)"
            fullWidth
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder="e.g. 123456# — sent as DTMF after connect with pauses for the IVR"
            disabled={loading}
            helperText="Digits, * and # only. After the callee answers, Twilio waits, then sends each key with short gaps before the voice stream starts."
          />

          <TextField
            label="Task (Optional)"
            fullWidth
            multiline
            rows={3}
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Enter task/context for the call..."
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
              'Create Twilio Call'
            )}
          </Button>

          {error && (
            <Alert severity="error">
              <Typography variant="body2" fontWeight="bold">
                Error
              </Typography>
              <Typography variant="body2">{error}</Typography>
            </Alert>
          )}

          {response && !error && (
            <Alert severity="success">
              <Typography variant="body2" fontWeight="bold">
                Call Created Successfully
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Call SID:</strong> {call?.sid || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Status:</strong> {call?.status || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>From:</strong> {call?.from || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>To:</strong> {call?.to || 'N/A'}
                </Typography>
              </Box>
            </Alert>
          )}

          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Note:</strong> Configure `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and
              `TWILIO_FROM_NUMBER`. Optional: `TWILIO_INCOMING_URL` (defaults to
              `https://askable.gentic.in/api/get-twilio-ws-url`).
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
}
