'use client';

import React from 'react';
import { Box } from '@mui/material';
import {
  askableHomepageV3Footer,
  askableHomepageV3Nav,
} from '@/cms/askable-homepage-v3';
import { askablePricingPageContent } from '@/cms/askable-pricing';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import PricingROIHero from './PricingROIHero';
import BillEstimator from './BillEstimator';
import PricingUsageGrid from './PricingUsageGrid';
import PricingFeatureMatrix from './PricingFeatureMatrix';
import PricingFAQ from './PricingFAQ';
import PricingFinalCTA from './PricingFinalCTA';
import AnswerSnippetBlock from '@/components/seo/AnswerSnippetBlock';
import GlossaryDefinitionBlock from '@/components/seo/GlossaryDefinitionBlock';
import { askableSeoAnswerContent } from '@/cms/askable-seo-answer-content';

type Props = { fontClassName?: string };

export default function PricingPageV2({ fontClassName }: Props) {
  return (
    <Box
      className={fontClassName}
      sx={{
        backgroundColor: '#eef1ff',
        backgroundImage: `
          radial-gradient(circle at 12% 14%, rgba(102, 126, 234, 0.2) 0%, transparent 34%),
          radial-gradient(circle at 88% 24%, rgba(118, 75, 162, 0.16) 0%, transparent 36%),
          radial-gradient(circle at 52% 88%, rgba(102, 126, 234, 0.14) 0%, transparent 34%),
          linear-gradient(180deg, #eef1ff 0%, #e2e8ff 52%, #eef1ff 100%)
        `,
      }}
    >
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>
      <PricingROIHero content={askablePricingPageContent.hero} />
      <BillEstimator />
      <PricingUsageGrid content={askablePricingPageContent.pricing} />
      <PricingFeatureMatrix content={askablePricingPageContent.matrix} />
      <PricingFAQ content={askablePricingPageContent.faq} />
      <AnswerSnippetBlock title={askableSeoAnswerContent.pricing.title} items={askableSeoAnswerContent.pricing.items} />
      <GlossaryDefinitionBlock title={askableSeoAnswerContent.glossary.title} items={askableSeoAnswerContent.glossary.items} />
      <PricingFinalCTA content={askablePricingPageContent.finalCta} />
      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}
