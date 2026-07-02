'use client';

import React from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  Container,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { askableContactPageContent } from '@/cms/askable-contact';
import { reportLeadFormConversion } from '@/lib/utils/analytics';

export default function AIConsultationRequestForm() {
  const content = askableContactPageContent.consultationForm;

  const [fullName, setFullName] = React.useState('');
  const [workEmail, setWorkEmail] = React.useState('');
  const [companyWebsite, setCompanyWebsite] = React.useState('');
  const [industry, setIndustry] = React.useState(content.industries[0]?.value ?? 'other');
  const [challenge, setChallenge] = React.useState(content.challenges[0]?.value ?? 'roi-clarity');
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [isError, setIsError] = React.useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!workEmail || !workEmail.includes('@')) {
      setIsError(true);
      setMessage('Please enter a valid work email.');
      return;
    }

    setLoading(true);
    setMessage('');
    setIsError(false);

    try {
      const response = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: workEmail,
          firstName: fullName || undefined,
          companyWebsite: companyWebsite || undefined,
          challenge,
          source: 'contact-page-consultation-form',
          metadata: {
            industry,
            challenge,
            formType: 'ai-consultation-request',
          },
        }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to submit your request right now.');
      }

      setMessage(content.successMessage);
      reportLeadFormConversion();
      setFullName('');
      setWorkEmail('');
      setCompanyWebsite('');
      setIndustry(content.industries[0]?.value ?? 'other');
      setChallenge(content.challenges[0]?.value ?? 'roi-clarity');
    } catch (error) {
      setIsError(true);
      setMessage(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ py: { xs: 5, md: 7 }, bgcolor: '#f8fafc' }}>
      <Container maxWidth="lg">
        <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
          <CardContent sx={{ p: { xs: 2.4, md: 3 } }}>
            <Stack spacing={2}>
              <Typography variant="h4" sx={{ color: '#0f172a', fontWeight: 800 }}>
                {content.title}
              </Typography>
              <Typography sx={{ color: '#475569', maxWidth: 900 }}>{content.subtitle}</Typography>

              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={1.4}>
                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4}>
                    <TextField
                      label={content.fields.fullNameLabel}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      fullWidth
                      size="small"
                    />
                    <TextField
                      label={content.fields.workEmailLabel}
                      value={workEmail}
                      onChange={(e) => setWorkEmail(e.target.value)}
                      fullWidth
                      size="small"
                      required
                    />
                  </Stack>

                  <TextField
                    label={content.fields.companyWebsiteLabel}
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                    fullWidth
                    size="small"
                    placeholder="https://example.com"
                  />

                  <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.4}>
                    <TextField
                      select
                      label={content.fields.industryLabel}
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      fullWidth
                      size="small"
                    >
                      {content.industries.map((item) => (
                        <MenuItem key={item.value} value={item.value}>
                          {item.label}
                        </MenuItem>
                      ))}
                    </TextField>
                    <TextField
                      select
                      label={content.fields.challengeLabel}
                      value={challenge}
                      onChange={(e) => setChallenge(e.target.value)}
                      fullWidth
                      size="small"
                    >
                      {content.challenges.map((item) => (
                        <MenuItem key={item.value} value={item.value}>
                          {item.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Stack>

                  <Button
                    type="submit"
                    variant="contained"
                    disabled={loading}
                    sx={{ textTransform: 'none', width: 'fit-content', fontWeight: 700 }}
                  >
                    {loading ? <CircularProgress size={18} color="inherit" /> : content.submitLabel}
                  </Button>

                  {message ? (
                    <Alert severity={isError ? 'error' : 'success'} sx={{ mt: 0.8 }}>
                      {message}
                    </Alert>
                  ) : null}
                </Stack>
              </Box>
            </Stack>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}

