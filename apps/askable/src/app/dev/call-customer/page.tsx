'use client';

/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/dev/call-customer/page
 *
 * Dev debug page: two-way Twilio bridge between fixed agent phone and a customer number.
 */

import React from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

const AGENT_PHONE = '+918197991999';

type CallCustomerResponse = {
  ok?: boolean;
  callSid?: string;
  agentPhone?: string;
  customerPhone?: string;
  provider?: string;
  error?: string;
};

export default function DevCallCustomerPage() {
  const [customerPhone, setCustomerPhone] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [response, setResponse] = React.useState<CallCustomerResponse | null>(null);

  const handleSubmit = async () => {
    if (!customerPhone.trim()) {
      setError('Customer phone number is required');
      return;
    }

    setLoading(true);
    setError(null);
    setResponse(null);

    try {
      const res = await fetch('/api/dev/call-customer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerPhone: customerPhone.trim() }),
      });
      const data = (await res.json()) as CallCustomerResponse;
      if (!res.ok) {
        setError(data.error || `Error: ${res.status} ${res.statusText}`);
        setResponse(data);
      } else {
        setResponse(data);
        setError(null);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create call');
      setResponse(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container maxWidth="sm" sx={{ py: 6 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 3 }}>
        <Stack spacing={3}>
          <Box>
            <Typography variant="h4" gutterBottom>
              Dev: Call Customer
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Creates a two-way Twilio call. Your phone rings first (
              {AGENT_PHONE}), then Twilio dials the customer and bridges you.
            </Typography>
          </Box>

          <TextField
            label="Your phone (agent)"
            fullWidth
            value={AGENT_PHONE}
            disabled
            helperText="Fixed for this debug page"
          />

          <TextField
            label="Customer phone number"
            fullWidth
            required
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="e.g. +919876543210"
            disabled={loading}
          />

          <Button
            variant="contained"
            color="primary"
            onClick={handleSubmit}
            disabled={loading || !customerPhone.trim()}
            fullWidth
            sx={{ py: 1.5 }}
          >
            {loading ? (
              <>
                <CircularProgress size={20} sx={{ mr: 1 }} />
                Connecting…
              </>
            ) : (
              'Start two-way call'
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
                Call initiated
              </Typography>
              <Box sx={{ mt: 1.5 }}>
                <Typography variant="body2" gutterBottom>
                  Call SID: {response.callSid || 'N/A'}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  Agent: {response.agentPhone || AGENT_PHONE}
                </Typography>
                <Typography variant="body2" gutterBottom>
                  Customer: {response.customerPhone || customerPhone}
                </Typography>
                <Typography variant="body2">Provider: {response.provider || 'twilio'}</Typography>
              </Box>
            </Alert>
          )}

          <Typography variant="caption" color="text.secondary">
            Requires TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM_NUMBER, and a public TwiML
            base (HANDOFF_PUBLIC_BASE_URL). Answer your phone first; the customer is dialed after the
            whisper prompt.
          </Typography>
        </Stack>
      </Paper>
    </Container>
  );
}
