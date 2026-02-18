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
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}

