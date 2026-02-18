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
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}

