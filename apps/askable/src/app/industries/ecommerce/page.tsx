'use client';

import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import EcommerceHero from '../../../components/industries/ecommerce/EcommerceHero';
import DeploymentSteps from '../../../components/industries/ecommerce/DeploymentSteps';
import IndustryChallenges from '../../../components/industries/ecommerce/IndustryChallenges';
import EcommerceFeatures from '../../../components/industries/ecommerce/EcommerceFeatures';
import ROISection from '../../../components/industries/ecommerce/ROISection';
import FinalCTA from '../../../components/industries/ecommerce/FinalCTA';
import SimpleFooter from '../../../components/SimpleFooter';
import LeadershipQuoteStrip from '@/components/seo/LeadershipQuoteStrip';
import AnswerSnippetBlock from '@/components/seo/AnswerSnippetBlock';
import GlossaryDefinitionBlock from '@/components/seo/GlossaryDefinitionBlock';
import { askableSeoAnswerContent } from '@/cms/askable-seo-answer-content';

export default function EcommercePage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <EcommerceHero useAskableWsWidget />
      <Script
        src="/askable-ws.js"
        data-site-id="askable-ecommerce"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
      <DeploymentSteps />
      <IndustryChallenges />
      <EcommerceFeatures />
      <ROISection />
      <LeadershipQuoteStrip
        title="Leadership notes for AI sizing assistant in e-commerce"
        quotes={[
          {
            name: 'Karthik Bacherao',
            role: 'Founder, Gentic AI',
            quote:
              'E-commerce growth comes from reducing buying friction fast. Voice-first product guidance and sizing clarity can recover high-intent sessions before abandonment.',
            linkedinUrl: 'https://www.linkedin.com/company/105597897',
          },
        ]}
      />
      <AnswerSnippetBlock title={askableSeoAnswerContent.industries.title} items={askableSeoAnswerContent.industries.items} />
      <GlossaryDefinitionBlock title={askableSeoAnswerContent.glossary.title} items={askableSeoAnswerContent.glossary.items} />
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}

