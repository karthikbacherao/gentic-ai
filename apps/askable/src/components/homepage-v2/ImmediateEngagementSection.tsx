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

type ImmediateEngagementSectionProps = {
  option: HomepageV2Option;
};

export default function ImmediateEngagementSection({ option }: ImmediateEngagementSectionProps) {
  const isOptionB = option === 'b';
  const [phoneMode, setPhoneMode] = React.useState<'call-now' | 'callback-30'>('call-now');

  return (
    <Box
      sx={{
        minHeight: '100vh',
        py: { xs: 6, md: 8 },
        background: '#f8fafc',
        display: 'flex',
        alignItems: 'center',
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={3} sx={{ mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: '#475569', letterSpacing: 1.2, fontWeight: 700 }}
          >
            Try it now!
          </Typography>
          <Typography variant="h3" sx={{ fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>
            Talk to Askable before you buy
          </Typography>
          <Typography sx={{ color: '#475569', maxWidth: 820 }}>
            Run a hands-on product experience instantly. Choose web or telephony, test real responses,
            and validate whether Askable fits your workflow in minutes.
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
            <Card sx={{ flex: 1, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
              <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                <Stack spacing={1.8}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
                    Talk to a website agent
                  </Typography>
                  <Typography sx={{ color: '#475569' }}>
                    Test a live embedded website agent with sales/support onboarding scenarios.
                  </Typography>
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
                  <Button variant="contained" href="/widget/test" sx={{ textTransform: 'none', width: 'fit-content' }}>
                    Start Web Chat Demo
                  </Button>
                </Stack>
              </CardContent>
            </Card>

            <Card sx={{ flex: 1, borderRadius: 3, border: '1px solid #e2e8f0', boxShadow: 'none' }}>
              <CardContent sx={{ p: { xs: 2.5, md: 3 } }}>
                <Stack spacing={1.8}>
                  <Typography variant="h5" sx={{ fontWeight: 700, color: '#0f172a' }}>
                    Talk to a phone agent
                  </Typography>
                  <Typography sx={{ color: '#475569' }}>
                    Call now or request an instant callback to experience real-time voice handling.
                  </Typography>
                  <TextField select label="Agent Type" size="small" fullWidth defaultValue="inbound-receptionist">
                    <MenuItem value="inbound-receptionist">Inbound Receptionist</MenuItem>
                    <MenuItem value="sales-qualifier">Sales Qualifier</MenuItem>
                    <MenuItem value="support-triage">Support Triage</MenuItem>
                  </TextField>
                  <FormControl>
                    <RadioGroup
                      row
                      value={phoneMode}
                      onChange={(event) =>
                        setPhoneMode(event.target.value as 'call-now' | 'callback-30')
                      }
                    >
                      <FormControlLabel value="call-now" control={<Radio size="small" />} label="Call now" />
                      <FormControlLabel
                        value="callback-30"
                        control={<Radio size="small" />}
                        label="Call me back"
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
                      />
                      <Button
                        variant="outlined"
                        href="/exotel/test-call"
                        sx={{ textTransform: 'none', width: 'fit-content' }}
                      >
                        Request Callback
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="outlined"
                      href="/exotel/test-call"
                      sx={{ textTransform: 'none', width: 'fit-content' }}
                    >
                      Call Phone Agent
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
