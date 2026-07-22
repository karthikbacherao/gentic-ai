'use client';

import React from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Container,
  FormControl,
  FormControlLabel,
  Radio,
  RadioGroup,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { HomepageV2Option } from './version';
import { askableHomepageV2Links } from '@/cms/askable-homepage-v2';
import { trackBookDemoClick, trackPhoneCallLead } from '@/lib/utils/analytics';

type ImmediateEngagementSectionProps = {
  option: HomepageV2Option;
  mode?: 'demo' | 'contact';
};

export default function ImmediateEngagementSection({ option, mode = 'demo' }: ImmediateEngagementSectionProps) {
  const isOptionB = option === 'b';
  const isContact = mode === 'contact';
  const [phoneMode, setPhoneMode] = React.useState<'call-now' | 'callback-30'>('call-now');
  const contactInputSx = isContact
    ? {
        '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.88)' },
        '& .MuiInputLabel-root.Mui-focused': { color: '#ffffff' },
        '& .MuiOutlinedInput-root': {
          color: '#ffffff',
          '& fieldset': { borderColor: 'rgba(255,255,255,0.7)' },
          '&:hover fieldset': { borderColor: '#ffffff' },
          '&.Mui-focused fieldset': { borderColor: '#ffffff' },
        },
        '& .MuiSelect-icon': { color: '#ffffff' },
      }
    : undefined;
  const timezone = typeof window !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone || '' : '';
  const locale = typeof navigator !== 'undefined' ? navigator.language || '' : '';
  const isIndia = timezone === 'Asia/Kolkata' || locale.toLowerCase().includes('-in');
  const dialPhoneNumber = isIndia
    ? askableHomepageV2Links.phone.askableSales.india
    : askableHomepageV2Links.phone.askableSales.us;

  return (
    <Box
      sx={{
        minHeight: '70vh',
        py: isContact ? 0 : { xs: 6, md: 8 },
        pt: isContact ? { xs: 0.5, md: 1 } : undefined,
        pb: isContact ? { xs: 2, md: 3 } : undefined,
        background: isContact ? '#e5e7eb' : '#f8fafc',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: isContact ? 2.5 : 4 }}>
          <Typography
            variant="overline"
            sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}
          >
            {isContact ? 'Contact Askable' : 'Try it now!'}
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            {isContact ? 'Talk to our team' : 'Talk to Askable before you buy'}
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 820 }}>
            {isContact
              ? 'Choose how you want to connect with us. Reach out through a web-first intake or request a direct callback to discuss your use case.'
              : 'Run a hands-on product experience instantly. Choose web or telephony, test real responses, and validate whether Askable fits your workflow in minutes.'}
          </Typography>
        </Stack>
        {isOptionB ? (
          <Card sx={{ borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
            <CardContent sx={{ p: { xs: 3, md: 4 } }}>
              <Stack spacing={2.5} alignItems="center" textAlign="center">
                <Typography variant="h4" sx={{ fontWeight: 700, color: '#0f172a' }}>
                  See Askable in action (no setup required)
                </Typography>
                <Typography sx={{ color: '#475569', maxWidth: 920 }}>
                  Step 1: Pick your goal &nbsp;•&nbsp; Step 2: Choose channel &nbsp;•&nbsp; Step 3: Experience a live response
                </Typography>
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.5}
                  sx={{ width: '100%', maxWidth: 900 }}
                >
                  <TextField select label="Goal" size="small" fullWidth defaultValue="qualify-leads">
                    <MenuItem value="qualify-leads">Qualify leads</MenuItem>
                    <MenuItem value="book-meetings">Book meetings</MenuItem>
                    <MenuItem value="support-triage">Support triage</MenuItem>
                  </TextField>
                  <TextField select label="Channel" size="small" fullWidth defaultValue="web">
                    <MenuItem value="web">Web</MenuItem>
                    <MenuItem value="telephony">Telephony</MenuItem>
                  </TextField>
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                  <Button variant="contained" href="/demo-landing" sx={{ textTransform: 'none' }}>
                    Run Demo
                  </Button>
                  <Button variant="outlined" href="/create-demo" sx={{ textTransform: 'none' }}>
                    Request Demo Walkthrough
                  </Button>
                </Stack>
              </Stack>
            </CardContent>
          </Card>
        ) : (
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2.5}>
            <Card
              sx={{
                flex: 1,
                borderRadius: 3,
                border: '1px solid #e2e8f0',
                boxShadow: 'none',
                ...(isContact && {
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderColor: 'transparent',
                }),
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                <Stack spacing={1.8}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: isContact ? '#ffffff' : '#0f172a' }}>
                    {isContact ? 'Click to Talk with a sales agent' : 'Talk to a website agent'}
                  </Typography>
                  <Typography sx={{ color: isContact ? 'rgba(255,255,255,0.9)' : '#475569' }}>
                    {isContact
                      ? 'Start an instant conversation with our sales agent to qualify your use case and next steps.'
                      : 'Test a live embedded website agent with sales/support onboarding scenarios.'}
                  </Typography>
                  {!isContact ? (
                    <>
                      <TextField select label="Agent Type" size="small" fullWidth defaultValue="sales">
                        <MenuItem value="sales">Sales</MenuItem>
                        <MenuItem value="support">Support</MenuItem>
                        <MenuItem value="onboarding">Onboarding</MenuItem>
                        <MenuItem value="booking">Booking</MenuItem>
                      </TextField>
                      <TextField
                        label="Optional Context URL"
                        placeholder="https://your-site.com/product-page"
                        size="small"
                        fullWidth
                      />
                    </>
                  ) : null}
                  <Button
                    variant="contained"
                    href={isContact ? '/agent/askable-sales?auto-start=true' : '/agent/askable-sales?auto-start=true'}
                    sx={{
                      textTransform: 'none',
                      width: 'fit-content',
                      ...(isContact && { bgcolor: '#ffffff', color: '#4338ca', '&:hover': { bgcolor: '#eef2ff' } }),
                    }}
                  >
                    {isContact ? 'Click to Talk' : 'Start Web Chat Demo'}
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            <Card
              sx={{
                flex: 1,
                borderRadius: 3,
                border: '1px solid #e2e8f0',
                boxShadow: 'none',
                ...(isContact && {
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  borderColor: 'transparent',
                }),
              }}
            >
              <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                <Stack spacing={1.8}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: isContact ? '#ffffff' : '#0f172a' }}>
                    {isContact ? 'Contact via phone' : 'Talk to a phone agent'}
                  </Typography>
                  <Typography sx={{ color: isContact ? 'rgba(255,255,255,0.9)' : '#475569' }}>
                    {isContact
                      ? 'Request a callback from our team and we will walk you through agent setup, integrations, and pricing.'
                      : 'Call now or request an instant callback to experience real-time voice handling.'}
                  </Typography>
                  {!isContact ? (
                    <TextField select label="Agent Type" size="small" fullWidth defaultValue="inbound-receptionist">
                      <MenuItem value="inbound-receptionist">Inbound Receptionist</MenuItem>
                      <MenuItem value="sales-qualifier">Sales Qualifier</MenuItem>
                      <MenuItem value="support-triage">Support Triage</MenuItem>
                    </TextField>
                  ) : null}
                  <FormControl>
                    <RadioGroup
                      row
                      value={phoneMode}
                      onChange={(event) =>
                        setPhoneMode(event.target.value as 'call-now' | 'callback-30')
                      }
                    >
                      <FormControlLabel
                        value="call-now"
                        control={<Radio size="small" sx={isContact ? { color: '#ffffff' } : undefined} />}
                        label="Call now"
                        sx={isContact ? { color: '#ffffff' } : undefined}
                      />
                      <FormControlLabel
                        value="callback-30"
                        control={<Radio size="small" sx={isContact ? { color: '#ffffff' } : undefined} />}
                        label="Call me back"
                        sx={isContact ? { color: '#ffffff' } : undefined}
                      />
                    </RadioGroup>
                  </FormControl>
                  {phoneMode === 'callback-30' ? (
                    <>
                      <TextField
                        label="Phone Number"
                        placeholder="+91 98765 43210"
                        size="small"
                        fullWidth
                        sx={contactInputSx}
                      />
                      <Button
                        variant="outlined"
                        href={isContact ? '/book-founder-demo' : '/exotel/test-call'}
                        onClick={() => {
                          if (isContact) {
                            trackBookDemoClick('immediate_engagement');
                          }
                        }}
                        sx={{
                          textTransform: 'none',
                          width: 'fit-content',
                          ...(isContact && { color: '#ffffff', borderColor: '#ffffff' }),
                        }}
                      >
                        {isContact ? 'Request Contact Callback' : 'Request Callback'}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outlined"
                      href={`tel:${dialPhoneNumber}`}
                      onClick={() => trackPhoneCallLead('immediate_engagement', { method: 'tel' })}
                      sx={{
                        textTransform: 'none',
                        width: 'fit-content',
                        ...(isContact && { color: '#ffffff', borderColor: '#ffffff' }),
                      }}
                    >
                      {isContact ? 'Call Now' : 'Call Phone Agent'}
                    </Button>
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        )}
      </Container>
    </Box>
  );
}
