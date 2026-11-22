'use client';

import { useEffect, useMemo, useState } from 'react';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
import type { ExperimentArm, ExperimentBrief, LandingSection } from '@/lib/config';
import { trackExperimentEvent } from '@/lib/events';
import { resolveLandingSections } from '@/lib/sections';
import { HeroVisual } from './HeroVisual';
import { LandingAppBar, LandingFooter, MARKETING_HERO_GRADIENT } from './LandingChrome';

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
  muted = false,
}: {
  id: string;
  eyebrow?: string;
  title: string;
  children: React.ReactNode;
  muted?: boolean;
}) {
  return (
    <Box
      id={id}
      component="section"
      sx={{
        py: { xs: 5, md: 7 },
        bgcolor: muted ? '#F3F4F6' : 'background.default',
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

function ContentSection({
  section,
  muted,
  eyebrow,
}: {
  section: LandingSection;
  muted?: boolean;
  eyebrow?: string;
}) {
  return (
    <SectionShell id={section.key} eyebrow={eyebrow} title={section.title} muted={muted}>
      {section.body ? (
        <Typography color="text.secondary" sx={{ maxWidth: 640 }}>
          {section.body}
        </Typography>
      ) : null}
      {section.bullets?.length ? (
        <List dense disablePadding>
          {section.bullets.map((bullet) => (
            <ListItem key={bullet} sx={{ px: 0 }}>
              <ListItemText primary={bullet} primaryTypographyProps={{ color: 'text.secondary' }} />
            </ListItem>
          ))}
        </List>
      ) : null}
    </SectionShell>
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
  const waitlist = sections.find((s) => s.key === 'waitlist') || {
    key: 'waitlist',
    title: 'Join the Beta Waitlist',
    body: arm.copy.waitlistFraming,
  };
  const faq = sections.find((s) => s.key === 'faq');
  const middle = sections.filter(
    (s) => s.key !== 'hero' && s.key !== 'waitlist' && s.key !== 'faq',
  );
  const questions = arm.copy.surveyQuestions;
  const visualSeed = [productName, hero.title, hero.body].filter(Boolean).join(' · ');

  return (
    <Box sx={{ bgcolor: 'background.default', minHeight: '100vh' }}>
      <LandingAppBar
        productName={productName}
        primaryCtaLabel={arm.copy.ctaLabel}
        onPrimaryCta={onCtaClick}
      />

      <Box component="main">
        <Box
          component="section"
          sx={{
            py: { xs: 6, md: 9 },
            background: MARKETING_HERO_GRADIENT,
            borderBottom: '1px solid',
            borderColor: 'rgba(148, 163, 184, 0.35)',
          }}
        >
          <Container maxWidth="md">
            <Box
              sx={{
                display: 'grid',
                gap: { xs: 3.5, md: 5 },
                gridTemplateColumns: { xs: '1fr', md: '1.1fr 0.9fr' },
                alignItems: 'center',
              }}
            >
              <Stack spacing={2.5}>
                <Typography variant="overline" color="text.secondary">
                  {productName} · Beta waitlist
                </Typography>
                <Typography
                  component="h1"
                  variant="h1"
                  sx={{ fontSize: { xs: '2.1rem', md: '3rem' }, maxWidth: 720 }}
                >
                  {hero.title}
                </Typography>
                {hero.body ? (
                  <Typography
                    variant="h6"
                    color="text.secondary"
                    sx={{ fontWeight: 400, maxWidth: 640 }}
                  >
                    {hero.body}
                  </Typography>
                ) : null}
                <Box>
                  <Button variant="contained" size="large" onClick={onCtaClick}>
                    {arm.copy.ctaLabel}
                  </Button>
                </Box>
              </Stack>
              <Box
                sx={{
                  borderRadius: 2,
                  overflow: 'hidden',
                  border: '1px solid',
                  borderColor: 'rgba(255, 255, 255, 0.55)',
                  bgcolor: '#ffffff',
                  boxShadow: '0 24px 60px rgba(2, 8, 23, 0.35)',
                }}
              >
                <HeroVisual seed={visualSeed} caption={productName} />
              </Box>
            </Box>
          </Container>
        </Box>

        {middle.map((section, index) => (
          <ContentSection
            key={section.key}
            section={section}
            muted={index % 2 === 1}
            eyebrow={
              section.key === 'problem'
                ? 'Why now'
                : section.key === 'solution' || section.key === 'proof'
                  ? 'Approach'
                  : section.key === 'audience'
                    ? 'Who it is for'
                    : section.key === 'features'
                      ? 'Capabilities'
                      : 'Overview'
            }
          />
        ))}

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
                {submitted ? 'On the waitlist' : arm.copy.ctaLabel}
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

        <SectionShell id="faq" eyebrow="FAQ" title={faq?.title || 'FAQ'} muted>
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

      <LandingFooter productName={productName} />
    </Box>
  );
}
