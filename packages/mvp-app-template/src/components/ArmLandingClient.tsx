'use client';

import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Container from '@mui/material/Container';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormHelperText from '@mui/material/FormHelperText';
import InputLabel from '@mui/material/InputLabel';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import OutlinedInput from '@mui/material/OutlinedInput';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ExperimentArm, ExperimentBrief } from '@/lib/config';
import { trackExperimentEvent } from '@/lib/events';
import { resolveLandingSections } from '@/lib/sections';

type Props = {
  arm: ExperimentArm;
  brief: ExperimentBrief;
  ingestUrl: string;
  ingestToken: string;
};

function SectionShell({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Box
      id={id}
      component="section"
      sx={{
        py: { xs: 5, md: 7 },
        borderBottom: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Container maxWidth="md">
        <Stack spacing={2.5}>
          {eyebrow ? (
            <Typography variant="overline" color="text.secondary">
              {eyebrow}
            </Typography>
          ) : null}
          <Typography variant="h2" sx={{ fontSize: { xs: '1.6rem', md: '2rem' } }}>
            {title}
          </Typography>
          {children}
        </Stack>
      </Container>
    </Box>
  );
}

export function ArmLandingClient({ arm, brief, ingestUrl, ingestToken }: Props) {
  const trackOpts = { ingestUrl, ingestToken };
  const [email, setEmail] = useState('');
  const [answers, setAnswers] = useState(['', '', '']);
  const [submitted, setSubmitted] = useState(false);
  const [surveyOpen, setSurveyOpen] = useState(false);
  const [done, setDone] = useState(false);

  const sections = useMemo(() => resolveLandingSections(arm, brief), [arm, brief]);
  const productName = brief.productContext?.productName || brief.title;

  useEffect(() => {
    void trackExperimentEvent(trackOpts, {
      event: 'page_view',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
    });
  }, [arm, ingestToken, ingestUrl]);

  const onCtaClick = () => {
    void trackExperimentEvent(trackOpts, {
      event: 'cta_click',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
      ctaLabel: arm.copy.ctaLabel,
    });
    document.getElementById('waitlist')?.scrollIntoView({ behavior: 'smooth' });
  };

  const onEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) return;
    void trackExperimentEvent(trackOpts, {
      event: 'email_submit',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
      email: trimmed,
      metadata: { emailDomain: trimmed.split('@')[1] || 'unknown' },
    });
    setSubmitted(true);
    setSurveyOpen(true);
    void trackExperimentEvent(trackOpts, {
      event: 'survey_start',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
    });
  };

  const onSurveySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void trackExperimentEvent(trackOpts, {
      event: 'survey_complete',
      armPath: arm.path,
      utmCampaign: arm.utmCampaign,
      expId: arm.expId,
      icpId: arm.icpId,
      hypId: arm.hypId,
      surveyAnswers: answers,
      metadata: {
        q1Len: answers[0].length,
        q2Len: answers[1].length,
        q3Len: answers[2].length,
      },
    });
    setDone(true);
  };

  const hero = sections.find((s) => s.key === 'hero') || {
    key: 'hero',
    title: arm.copy.hero,
    body: arm.copy.subhead,
  };
  const problem = sections.find((s) => s.key === 'problem');
  const solution = sections.find((s) => s.key === 'solution' || s.key === 'proof');
  const waitlist = sections.find((s) => s.key === 'waitlist') || {
    key: 'waitlist',
    title: 'Join the Beta Waitlist',
    body: arm.copy.waitlistFraming,
  };
  const faq = sections.find((s) => s.key === 'faq');
  const questions = arm.copy.surveyQuestions;

  return (
    <Box component="main" sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      {/* 1. Hero */}
      <Box
        component="section"
        sx={{
          py: { xs: 7, md: 10 },
          bgcolor: 'background.default',
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Container maxWidth="md">
          <Stack spacing={3}>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              <Chip label={productName} variant="outlined" size="small" />
              <Chip label="Beta Waitlist · Concierge" size="small" />
            </Stack>
            <Typography
              component="h1"
              variant="h1"
              sx={{ fontSize: { xs: '2.1rem', md: '3rem' }, maxWidth: 720 }}
            >
              {hero.title}
            </Typography>
            {hero.body ? (
              <Typography variant="h6" color="text.secondary" sx={{ fontWeight: 400, maxWidth: 640 }}>
                {hero.body}
              </Typography>
            ) : null}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button variant="contained" size="large" onClick={onCtaClick}>
                {arm.copy.ctaLabel}
              </Button>
              <Button variant="text" size="large" href="#faq" sx={{ justifyContent: 'flex-start' }}>
                Read FAQ
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Painted-door measurement · utm_campaign={arm.utmCampaign}
            </Typography>
          </Stack>
        </Container>
      </Box>

      {/* 2. Problem */}
      {problem ? (
        <SectionShell id="problem" eyebrow="Why now" title={problem.title}>
          {problem.body ? (
            <Typography color="text.secondary" sx={{ maxWidth: 640 }}>
              {problem.body}
            </Typography>
          ) : null}
          {problem.bullets?.length ? (
            <List dense disablePadding>
              {problem.bullets.map((bullet) => (
                <ListItem key={bullet} sx={{ px: 0 }}>
                  <ListItemText primary={bullet} primaryTypographyProps={{ color: 'text.secondary' }} />
                </ListItem>
              ))}
            </List>
          ) : null}
        </SectionShell>
      ) : null}

      {/* 3. Solution / outcomes */}
      {solution ? (
        <SectionShell id="solution" eyebrow="Approach" title={solution.title}>
          {solution.body ? (
            <Typography color="text.secondary" sx={{ maxWidth: 640 }}>
              {solution.body}
            </Typography>
          ) : null}
          {solution.bullets?.length ? (
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={2}
              useFlexGap
              sx={{ pt: 1 }}
            >
              {solution.bullets.map((bullet) => (
                <Box
                  key={bullet}
                  sx={{
                    flex: 1,
                    p: 2.5,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1,
                  }}
                >
                  <Typography variant="body1" color="text.secondary">
                    {bullet}
                  </Typography>
                </Box>
              ))}
            </Stack>
          ) : null}
        </SectionShell>
      ) : null}

      {/* 4. Waitlist */}
      <SectionShell id="waitlist" eyebrow="Next step" title={waitlist.title}>
        <Typography color="text.secondary">{waitlist.body || arm.copy.waitlistFraming}</Typography>
        <Box
          component="form"
          onSubmit={onEmailSubmit}
          noValidate
          sx={{
            mt: 1,
            p: { xs: 2.5, md: 3 },
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1,
            maxWidth: 520,
          }}
        >
          <Stack spacing={2}>
            <FormControl required disabled={submitted} fullWidth>
              <InputLabel htmlFor="waitlist-email">Work email</InputLabel>
              <OutlinedInput
                id="waitlist-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
              <FormHelperText>
                We only use this for concierge follow-up on this demand test.
              </FormHelperText>
            </FormControl>
            <Button type="submit" variant="contained" disabled={submitted}>
              {submitted ? 'On the waitlist' : 'Join waitlist'}
            </Button>
          </Stack>
        </Box>

        {surveyOpen ? (
          <Box
            component="form"
            onSubmit={onSurveySubmit}
            noValidate
            sx={{
              mt: 2,
              p: { xs: 2.5, md: 3 },
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1,
              maxWidth: 640,
            }}
          >
            <Typography variant="h3" sx={{ fontSize: '1.15rem', mb: 2 }}>
              3 quick questions
            </Typography>
            <Stack spacing={2.5}>
              {questions.map((q, i) => (
                <FormControl key={q} required fullWidth disabled={done}>
                  <InputLabel htmlFor={`survey-q${i}`}>{q}</InputLabel>
                  <OutlinedInput
                    id={`survey-q${i}`}
                    name={`q${i + 1}`}
                    multiline
                    minRows={2}
                    value={answers[i]}
                    onChange={(e) => {
                      const next = [...answers];
                      next[i] = e.target.value;
                      setAnswers(next);
                    }}
                  />
                </FormControl>
              ))}
              <Button type="submit" variant="contained" disabled={done}>
                {done ? 'Responses recorded' : 'Submit responses'}
              </Button>
              {done ? (
                <Typography variant="body2" color="text.secondary">
                  Thanks — your concierge beta responses were recorded (measurement only).
                </Typography>
              ) : null}
            </Stack>
          </Box>
        ) : null}
      </SectionShell>

      {/* 5. FAQ */}
      <SectionShell id="faq" eyebrow="FAQ" title={faq?.title || 'FAQ'}>
        {faq?.body ? <Typography color="text.secondary">{faq.body}</Typography> : null}
        <Stack divider={<Divider flexItem />} spacing={2}>
          {arm.copy.faqAeo.map((item) => (
            <Box key={item.q}>
              <Typography variant="subtitle1" fontWeight={700}>
                {item.q}
              </Typography>
              <Typography color="text.secondary">{item.a}</Typography>
            </Box>
          ))}
        </Stack>
      </SectionShell>
    </Box>
  );
}
