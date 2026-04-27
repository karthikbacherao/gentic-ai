'use client';

import React from 'react';
import { Box } from '@mui/material';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { askablePricingPageContent } from '@/cms/askable-pricing';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import MainNavbar from '@/components/homepage-v3/MainNavbar';
import ScrollRevealSection from '@/components/homepage-v3/ScrollRevealSection';
import PricingROIHero from './PricingROIHero';
import PricingUsageGrid from './PricingUsageGrid';
import PricingFeatureMatrix from './PricingFeatureMatrix';
import PricingFAQ from './PricingFAQ';
import PricingFinalCTA from './PricingFinalCTA';

type Props = { fontClassName?: string };

export default function PricingPage({ fontClassName }: Props) {
  return (
    <Box className={fontClassName} sx={{ bgcolor: 'background.default' }}>
      <MainNavbar {...askableHomepageV3Nav} />
      <PricingROIHero content={askablePricingPageContent.hero} />
      <ScrollRevealSection><PricingUsageGrid content={askablePricingPageContent.pricing} /></ScrollRevealSection>
      <ScrollRevealSection><PricingFeatureMatrix content={askablePricingPageContent.matrix} /></ScrollRevealSection>
      <ScrollRevealSection><PricingFAQ content={askablePricingPageContent.faq} /></ScrollRevealSection>
      <ScrollRevealSection><PricingFinalCTA content={askablePricingPageContent.finalCta} /></ScrollRevealSection>
      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}
