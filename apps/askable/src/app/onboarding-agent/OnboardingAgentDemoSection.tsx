'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Stack,
  useTheme,
  useMediaQuery,
  TextField,
  Button,
} from '@mui/material';
import Script from 'next/script';

export type OnboardingQuestion = {
  id: string;
  label: string;
  helperText?: string;
};

// Onboarding agent questions are configurable here.
// They are also overridable via CMS (`onboardingAgent.demo.questions`).
const defaultOnboardingQuestions: OnboardingQuestion[] = [
  {
    id: 'goal',
    label: 'What brings you to us today, and what are you hoping to achieve in the next 3–6 months?',
  },
  {
    id: 'product_interest',
    label: 'Which product or solution are you most interested in exploring first?',
  },
  {
    id: 'current_approach',
    label: 'How are you handling this problem today, and what’s limiting your current approach?',
  },
  {
    id: 'primary_users',
    label: 'Who will be the primary users or teams using our product day to day?',
  },
  {
    id: 'volume',
    label: 'Roughly how many customers, leads, or transactions do you handle in a typical month?',
  },
  {
    id: 'tools',
    label: 'What tools or systems do you already use that we should integrate with?',
  },
  {
    id: 'compliance',
    label: 'Are there any security, compliance, or approval requirements we should be aware of?',
  },
  {
    id: 'onboarding_success',
    label: 'What does a successful onboarding look like for you in the first 30 days?',
  },
  {
    id: 'stakeholders',
    label: 'Who else on your team should be involved in the onboarding process?',
  },
  {
    id: 'go_live_timeline',
    label: 'When are you hoping to go live if everything looks like a good fit?',
  },
];

export type OnboardingAgentDemoContent = {
  title: string;
  subtitle: string;
  helperText?: string;
  questions?: string[];
};

export function OnboardingAgentDemoSection({
  content,
}: {
  content?: Partial<OnboardingAgentDemoContent>;
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const firstFieldRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const [apiBaseUrl, setApiBaseUrl] = useState(
    process.env.NODE_ENV === 'development'
      ? 'http://localhost:3000'
      : 'https://askable.gentic.in',
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setApiBaseUrl(window.location.origin);
    }
  }, []);

  const mergedTitle =
    content?.title ?? 'Real-time onboarding demo';
  const mergedSubtitle =
    content?.subtitle ??
    'Talk to the onboarding agent on the left and see how it simplifies collecting onboarding data.';
  const mergedHelperText =
    content?.helperText ??
    'As you speak, Askable fills this onboarding form behind the scenes—so sales, success, and ops teams get clean, actionable context.';

  const questionsFromCms =
    content?.questions && content.questions.length > 0
      ? content.questions.map((q, index) => ({
          id: `q_${index + 1}`,
          label: q,
        }))
      : undefined;

  const questions: OnboardingQuestion[] =
    questionsFromCms ?? defaultOnboardingQuestions;

  return (
    <Box
      id="request-demo"
      sx={{
        py: { xs: 8, md: 12 },
        background: 'linear-gradient(135deg, #0f0f23 0%, #1a1a2e 50%, #16213e 100%)',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `
            radial-gradient(circle at 70% 30%, rgba(102, 126, 234, 0.2) 0%, transparent 50%),
            radial-gradient(circle at 30% 70%, rgba(118, 75, 162, 0.2) 0%, transparent 50%)
          `,
          pointerEvents: 'none',
        },
      }}
    >
      {/* Embedded voice widget in voice-form mode */}
      <Script
        src="/versions/dev/askable-ws.js"
        data-site-id="askable-onboarding-agent"
        data-widget-type="ws"
        data-api-base-url={apiBaseUrl}
        data-embed-container="#onboarding-agent-embed-container"
        data-embed="true"
        data-form-id="onboarding-agent-form"
        data-language="en"
        data-auto-open="false"
        data-auto-start="false"
        data-theme="dark"
        data-size="medium"
        data-label="Start voice onboarding"
        strategy="afterInteractive"
      />
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 1 }}>
        <Stack spacing={5} alignItems="center" textAlign="center">
          <Stack spacing={2}>
            <Typography
              variant={isMobile ? 'h4' : 'h3'}
              sx={{
                fontWeight: 700,
                color: 'white',
                lineHeight: 1.2,
              }}
            >
              {mergedTitle}
            </Typography>
            <Typography
              variant="h6"
              sx={{
                color: 'rgba(255,255,255,0.8)',
                fontWeight: 400,
                maxWidth: 640,
                mx: 'auto',
                lineHeight: 1.5,
              }}
            >
              {mergedSubtitle}
            </Typography>
          </Stack>

          {/* Single column: CTA, voice widget, and onboarding form */}
          <Box
            sx={{
              width: '100%',
              maxWidth: 720,
              mx: 'auto',
              p: { xs: 3, md: 4 },
              borderRadius: 3,
              backgroundColor: 'rgba(255,255,255,0.06)',
              border: '1px solid rgba(255,255,255,0.12)',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              textAlign: 'left',
            }}
          >
            <Stack spacing={3} alignItems="stretch">
              <Stack spacing={1.5} alignItems="flex-start">
                <Typography
                  variant="h5"
                  sx={{ fontWeight: 600, color: 'white' }}
                >
                  Start the voice-led onboarding
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ color: 'rgba(255,255,255,0.75)', maxWidth: 540 }}
                >
                  Click the button below to start the onboarding agent, then
                  speak your answers while the form fills itself in real time.
                </Typography>
                <Button
                  variant="contained"
                  color="primary"
                  sx={{
                    mt: 1,
                    borderRadius: 999,
                    px: 3,
                    py: 1,
                    textTransform: 'none',
                    fontWeight: 600,
                  }}
                  onClick={() => {
                    const firstField = firstFieldRef.current;
                    if (firstField && typeof firstField.focus === 'function') {
                      firstField.focus();
                    }
                    // Widget mic is controlled inside the embed; this CTA
                    // encourages users to start talking to the agent.
                  }}
                >
                  Start voice onboarding
                </Button>
              </Stack>

              <Box
                id="onboarding-agent-embed-container"
                sx={{
                  width: '100%',
                  mt: 2,
                  mb: 3,
                  p: 3,
                  borderRadius: 3,
                  backgroundColor: 'rgba(9,9,24,0.9)',
                  border: '1px solid rgba(255,255,255,0.16)',
                  boxShadow: '0 16px 32px rgba(0,0,0,0.45)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  minHeight: 220,
                }}
              >
                <Typography
                  variant="subtitle1"
                  sx={{ fontWeight: 600, color: 'white', textAlign: 'center', mb: 1 }}
                >
                  Voice onboarding agent
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: 'rgba(255,255,255,0.75)',
                    textAlign: 'center',
                    maxWidth: 320,
                  }}
                >
                  The embedded widget will listen to your answers and update the
                  onboarding form fields below.
                </Typography>
              </Box>

              <Stack spacing={1.5}>
                <Typography
                  variant="body1"
                  sx={{
                    color: 'rgba(255,255,255,0.95)',
                    fontWeight: 500,
                    lineHeight: 1.5,
                  }}
                >
                  Answer these onboarding questions so the agent and your team
                  start with the right context from the very first conversation.
                </Typography>
              </Stack>

              <Typography
                variant="body2"
                sx={{ color: 'rgba(255,255,255,0.7)' }}
              >
                This form shows how the onboarding agent behaves like a voice form—capturing each
                answer while you talk, and keeping the data structured for your team and tools.
              </Typography>

              <Box
                id="onboarding-agent-form"
                component="form"
                sx={{ mt: 1, display: 'grid', gap: 2.5 }}
              >
                {questions.map((q, index) => (
                  <Stack key={q.id} spacing={1}>
                    <Typography
                      variant="subtitle2"
                      sx={{ color: 'rgba(255,255,255,0.9)', fontWeight: 500 }}
                    >
                      {q.label}
                    </Typography>
                    <TextField
                      name={q.id}
                      label={q.label}
                      variant="outlined"
                      size="small"
                      multiline
                      minRows={2}
                      fullWidth
                      InputLabelProps={{
                        shrink: true,
                        sx: {
                          color: 'rgba(255,255,255,0.9)',
                        },
                      }}
                      inputRef={(el) => {
                        if (index === 0) {
                          firstFieldRef.current = el;
                        }
                      }}
                      sx={{
                        '& .MuiOutlinedInput-root': {
                          color: 'rgba(255,255,255,0.95)',
                          '& fieldset': {
                            borderColor: 'rgba(255,255,255,0.35)',
                          },
                          '&:hover fieldset': {
                            borderColor: 'rgba(255,255,255,0.7)',
                          },
                          '&.Mui-focused fieldset': {
                            borderColor: '#667eea',
                          },
                          backgroundColor: 'rgba(15,15,35,0.9)',
                        },
                        '& .MuiInputBase-input': {
                          fontSize: '0.9rem',
                        },
                      }}
                    />
                  </Stack>
                ))}

                <Button
                  type="submit"
                  variant="outlined"
                  sx={{
                    mt: 1,
                    justifySelf: 'flex-start',
                    borderRadius: 999,
                    px: 3,
                    py: 1,
                    textTransform: 'none',
                    fontWeight: 600,
                    borderColor: 'rgba(255,255,255,0.5)',
                    color: 'rgba(255,255,255,0.9)',
                    '&:hover': {
                      borderColor: '#667eea',
                      backgroundColor: 'rgba(102,126,234,0.1)',
                    },
                  }}
                >
                  Submit onboarding form
                </Button>
              </Box>
            </Stack>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
}

export default OnboardingAgentDemoSection;

