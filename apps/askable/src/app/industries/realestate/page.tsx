'use client';

import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import RealEstateHero from '../../../components/industries/realestate/RealEstateHero';
import WhyVoiceAI from '../../../components/industries/realestate/WhyVoiceAI';
import DataDrivenInsights from '../../../components/industries/realestate/DataDrivenInsights';
import IndustryChallenges from '../../../components/industries/realestate/IndustryChallenges';
import DeploymentSteps from '../../../components/industries/realestate/DeploymentSteps';
import RealEstateFeatures from '../../../components/industries/realestate/RealEstateFeatures';
import ROISection from '../../../components/industries/realestate/ROISection';
import FinalCTA from '../../../components/industries/realestate/FinalCTA';
import SimpleFooter from '../../../components/SimpleFooter';
import LeadershipQuoteStrip from '@/components/seo/LeadershipQuoteStrip';
import AnswerSnippetBlock from '@/components/seo/AnswerSnippetBlock';
import GlossaryDefinitionBlock from '@/components/seo/GlossaryDefinitionBlock';
import { askableSeoAnswerContent } from '@/cms/askable-seo-answer-content';

export default function RealEstatePage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <RealEstateHero useAskableWsWidget />
      <Script
        src="/versions/v0.1/askable-ws.js"
        data-site-id="askable-realestate"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
      <WhyVoiceAI />
      <DataDrivenInsights />
      <IndustryChallenges />
      <DeploymentSteps />
      <RealEstateFeatures />
      <ROISection />
      <LeadershipQuoteStrip
        title="Leadership notes for AI lead qualification in Indian real estate"
        quotes={[
          {
            name: 'Karthik Bacherao',
            role: 'Founder, Gentic AI',
            quote:
              'Indian real estate teams should treat voice AI as a qualification and routing engine, not just a support bot, to protect ad spend and accelerate site visits.',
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

