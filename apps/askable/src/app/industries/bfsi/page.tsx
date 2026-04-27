'use client';

import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import BFSIHero from '../../../components/industries/bfsi/BFSIHero';
import DeploymentSteps from '../../../components/industries/bfsi/DeploymentSteps';
import IndustryChallenges from '../../../components/industries/bfsi/IndustryChallenges';
import BFSIFeatures from '../../../components/industries/bfsi/BFSIFeatures';
import ROISection from '../../../components/industries/bfsi/ROISection';
import FinalCTA from '../../../components/industries/bfsi/FinalCTA';
import SimpleFooter from '../../../components/SimpleFooter';
import LeadershipQuoteStrip from '@/components/seo/LeadershipQuoteStrip';
import AnswerSnippetBlock from '@/components/seo/AnswerSnippetBlock';
import GlossaryDefinitionBlock from '@/components/seo/GlossaryDefinitionBlock';
import { askableSeoAnswerContent } from '@/cms/askable-seo-answer-content';

export default function BFSIPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <BFSIHero useAskableWsWidget />
      <Script
        src="/versions/askable-ws-script-processor/askable-ws.js"
        data-site-id="askable-bfsi"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
      <ROISection />
      <DeploymentSteps />
      <IndustryChallenges />
      <BFSIFeatures />
      <LeadershipQuoteStrip
        title="Leadership notes for automated voice AI in retail banking"
        quotes={[
          {
            name: 'Karthik Bacherao',
            role: 'Founder, Gentic AI',
            quote:
              'Retail banking teams should optimize for compliance-safe automation first, then scale multilingual servicing once escalation confidence is established.',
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

