import React from 'react';
import { Box } from '@mui/material';
import DemoLandingHero from '../demo-landing/DemoLandingHero';
import IndustriesSection from '../demo-landing/IndustriesSection';
import OnboardingAgentDemoSection from './OnboardingAgentDemoSection';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const askableCms = require('../../cms/askable');

const onboardingContent = askableCms.onboardingAgent || {};
const demoLandingContent = askableCms.demoLanding || {};

export default function OnboardingAgentPage() {
  const heroContent = onboardingContent.hero ?? demoLandingContent.hero;

  const industriesConfig = onboardingContent.industries ?? {};
  const industriesItems =
    industriesConfig.items ?? demoLandingContent.industries ?? [];

  const industriesTitle =
    industriesConfig.title ?? 'Industries where onboarding matters most';
  const industriesSubtitle =
    industriesConfig.subtitle ??
    'Askable’s onboarding agents can qualify, educate, and activate customers in the very first conversation.';

  const demoContent = onboardingContent.demo ?? {};

  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
        bgcolor: 'background.default',
      }}
    >
      {/* 1) Hero: voice-led onboarding value */}
      <DemoLandingHero content={heroContent} />

      {/* 2) Industries with use cases */}
      <IndustriesSection
        industries={industriesItems}
        title={industriesTitle}
        subtitle={industriesSubtitle}
      />

      {/* 3) Real-time onboarding demo (voice form agent) */}
      <OnboardingAgentDemoSection content={demoContent} />
    </Box>
  );
}

