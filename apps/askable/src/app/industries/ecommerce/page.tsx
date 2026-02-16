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
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}

