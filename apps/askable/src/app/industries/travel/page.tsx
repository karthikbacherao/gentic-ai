'use client';

import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import TravelHero from '../../../components/industries/travel/TravelHero';
import DeploymentSteps from '../../../components/industries/travel/DeploymentSteps';
import IndustryChallenges from '../../../components/industries/travel/IndustryChallenges';
import TravelFeatures from '../../../components/industries/travel/TravelFeatures';
import ROISection from '../../../components/industries/travel/ROISection';
import FinalCTA from '../../../components/industries/travel/FinalCTA';
import SimpleFooter from '../../../components/SimpleFooter';
import LeadershipQuoteStrip from '@/components/seo/LeadershipQuoteStrip';
import AnswerSnippetBlock from '@/components/seo/AnswerSnippetBlock';
import GlossaryDefinitionBlock from '@/components/seo/GlossaryDefinitionBlock';
import { askableSeoAnswerContent } from '@/cms/askable-seo-answer-content';

export default function TravelPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <TravelHero useAskableWsWidget />
      <Script
        src="/versions/v0.1.3/askable-ws.js"
        data-site-id="askable-travel"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
      <DeploymentSteps />
      <IndustryChallenges />
      <TravelFeatures />
      <ROISection />
      <LeadershipQuoteStrip
        title="Leadership notes for OTAs and tour operators"
        quotes={[
          {
            name: 'Karthik Bacherao',
            role: 'Founder, Gentic AI',
            quote:
              'OTAs and operators win by reducing booking friction during high-intent sessions. Voice AI should prioritize itinerary clarity, rebooking speed, and conversion continuity.',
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

