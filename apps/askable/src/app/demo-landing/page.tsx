import React from 'react';
import { Box } from '@mui/material';
import DemoLandingNav from './DemoLandingNav';
import DemoLandingHero from './DemoLandingHero';
import IndustriesSection from './IndustriesSection';
import AgentsVsBotsSection from './AgentsVsBotsSection';
import DemoLandingCTASection from './DemoLandingCTASection';
import DemoLandingFooter from './DemoLandingFooter';

// eslint-disable-next-line @typescript-eslint/no-require-imports
// Load CMS content from the askable-local cms folder so this works in all environments (including Docker builds)
const askableCms = require('../../cms/askable');
const demoLandingContent = askableCms.demoLanding || {};

/**
 * Demo landing page: hero, industries, agents vs bots, CTA (top + bottom), SEO-rich.
 * Content is driven by /cms/askable.js demoLanding.
 */
export default function DemoLandingPage() {
  const hero = demoLandingContent.hero;
  const industries = demoLandingContent.industries;
  const agentsVsBots = demoLandingContent.agentsVsBots;
  const cta = demoLandingContent.cta;

  return (
    <Box sx={{ margin: 0, padding: 0, overflowX: 'hidden' }}>
      <DemoLandingNav />
      <DemoLandingHero content={hero} />
      <IndustriesSection industries={industries} />
      <AgentsVsBotsSection content={agentsVsBots} />
      <DemoLandingCTASection content={cta} />
      <DemoLandingFooter />
    </Box>
  );
}
