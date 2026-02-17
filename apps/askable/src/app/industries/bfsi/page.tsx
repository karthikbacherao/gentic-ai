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
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}

