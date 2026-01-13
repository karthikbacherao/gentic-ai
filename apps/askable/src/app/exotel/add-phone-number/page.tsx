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

export default function AddPhoneNumberPage() {
  const [phoneNumber, setPhoneNumber] = React.useState<string>('');
  const [agentId, setAgentId] = React.useState<string>('');
  const [loading, setLoading] = React.useState<boolean>(false);
  const [response, setResponse] = React.useState<any>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<boolean>(false);

  const handleSubmit = async () => {
    if (!phoneNumber.trim()) {
      setError('Phone number is required');
      return;
    }

    if (!agentId.trim()) {
      setError('Agent ID is required');
      return;
    }

    setLoading(true);
    setError(null);
    setResponse(null);
    setSuccess(false);

    try {
      const res = await fetch('/api/exotel/add-phone-number', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          phoneNumber: phoneNumber.trim(),
          agentId: agentId.trim(),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || `Error: ${res.status} ${res.statusText}`);
        setResponse(data);
        setSuccess(false);
      } else {
        setResponse(data);
        setError(null);
        setSuccess(true);
        // Clear form on success
        setPhoneNumber('');
        setAgentId('');
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to store phone number mapping');
      setResponse(null);
      setSuccess(false);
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
              Associate Phone Number with Agent
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Associate a phone number with an agent ID for Exotel calls. The phone number will be
              automatically looked up when creating calls or receiving calls from Exotel.
              <br />
              <br />
              <strong>Note:</strong> Exotel sends phone numbers with a leading 0 (e.g., 8197991999 → 08197991999).
              The system handles this automatically.
            </Typography>
          </Box>

          <TextField
            label="Phone Number"
            fullWidth
            required
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="e.g. 8197991999 or 08197991999"
            helperText="Phone number (with or without leading 0 - both formats are supported)"
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <TextField
            label="Agent ID"
            fullWidth
            required
            value={agentId}
            onChange={(e) => setAgentId(e.target.value)}
            placeholder="e.g. test-widget-agent-001"
            helperText="The agent ID (siteId) to associate with this phone number"
            disabled={loading}
            onKeyPress={handleKeyPress}
          />

          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmit}
            disabled={loading || !phoneNumber.trim() || !agentId.trim()}
            fullWidth
            sx={{ py: 1.5 }}
          >
            {loading ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Storing Mapping...
              </>
            ) : (
              'Store Phone Number Mapping'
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

          {success && response && (
            <Alert severity="success">
              <Typography variant="body2" fontWeight="bold">
                Phone Number Mapping Stored Successfully
              </Typography>
              <Box sx={{ mt: 2 }}>
                <Typography variant="body2" gutterBottom>
                  <strong>Phone Number:</strong> {response.phoneNumber || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  <strong>Agent ID:</strong> {response.agentId || 'N/A'}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  This phone number will now be automatically associated with the agent when creating
                  calls or receiving calls from Exotel.
                </Typography>
              </Box>
            </Alert>
          )}

          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" color="text.secondary">
              <strong>How it works:</strong>
              <br />
              • When you create a call via /api/exotel/create-call, the system will look up the agent ID
              from the phone number and pass it as a custom parameter.
              <br />
              • When Exotel calls /api/exotel/get-vapi-url, the system will look up the agent ID from
              the "From" phone number.
              <br />
              • Phone numbers are normalized automatically (handles leading 0 format from Exotel).
            </Typography>
          </Box>
        </Stack>
      </Paper>
    </Container>
  );
}
