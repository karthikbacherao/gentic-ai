'use client';

import React from 'react';
import { Box } from '@mui/material';
import {
  askableHomepageV3AgentTemplates,
  askableHomepageV3Deployment,
  askableHomepageV3Engagement,
  askableHomepageV3Footer,
  askableHomepageV3FinalCta,
  askableHomepageV3Hero,
  askableHomepageV3IndustrySolutions,
  askableHomepageV3Nav,
  askableHomepageV3PricingPreview,
  askableHomepageV3ValueArchitecture,
} from '@/cms/askable-homepage-v3';
import HomepageV3AgentTemplates from './HomepageV3AgentTemplates';
import HomepageV3DeploymentProcess from './HomepageV3DeploymentProcess';
import HomepageV3FinalCta from './HomepageV3FinalCta';
import HomepageV3Hero from './HomepageV3Hero';
import HomepageV3ImmediateEngagement from './HomepageV3ImmediateEngagement';
import HomepageV3IndustrySolutions from './HomepageV3IndustrySolutions';
import HomepageV3PricingPreview from './HomepageV3PricingPreview';
import HomepageV3ValueArchitecture from './HomepageV3ValueArchitecture';
import HomepageV3Footer from './HomepageV3Footer';
import MainNavbar from './MainNavbar';
import ScrollRevealSection from './ScrollRevealSection';

export type HomepageV3Props = {
  /** Optional `next/font` class (e.g. Inter) for typography on this page */
  fontClassName?: string;
};

/**
 * Askable marketing homepage v3 — composes CMS-driven sections.
 * Sticky nav plus hero and immediate engagement; add further sections below as needed.
 */
export default function HomepageV3({ fontClassName }: HomepageV3Props) {
  return (
    <Box
      className={fontClassName}
      sx={{
        minHeight: '100vh',
        bgcolor: 'background.default',
        fontFamily: 'inherit',
        '& section': {
          minHeight: { xs: 'auto', md: '72vh', lg: '80vh' },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
        },
      }}
    >
      <MainNavbar {...askableHomepageV3Nav} />
      <HomepageV3Hero content={askableHomepageV3Hero} />
      <HomepageV3ImmediateEngagement content={askableHomepageV3Engagement} />
      <HomepageV3AgentTemplates content={askableHomepageV3AgentTemplates} />
      <HomepageV3IndustrySolutions content={askableHomepageV3IndustrySolutions} />
      <ScrollRevealSection>
        <HomepageV3ValueArchitecture content={askableHomepageV3ValueArchitecture} />
      </ScrollRevealSection>
      <ScrollRevealSection>
        <HomepageV3DeploymentProcess content={askableHomepageV3Deployment} />
      </ScrollRevealSection>
      <ScrollRevealSection>
        <HomepageV3PricingPreview content={askableHomepageV3PricingPreview} />
      </ScrollRevealSection>
      <ScrollRevealSection>
        <HomepageV3FinalCta content={askableHomepageV3FinalCta} />
      </ScrollRevealSection>
      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}
