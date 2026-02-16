'use client';

import React from 'react';
import { Box } from '@mui/material';
import RealEstateHero from '../../../../components/industries/realestate/RealEstateHero';
import WhyVoiceAI from '../../../../components/industries/realestate/WhyVoiceAI';
import DataDrivenInsights from '../../../../components/industries/realestate/DataDrivenInsights';
import IndustryChallenges from '../../../../components/industries/realestate/IndustryChallenges';
import DeploymentSteps from '../../../../components/industries/realestate/DeploymentSteps';
import RealEstateFeatures from '../../../../components/industries/realestate/RealEstateFeatures';
import ROISection from '../../../../components/industries/realestate/ROISection';
import FinalCTA from '../../../../components/industries/realestate/FinalCTA';
import SimpleFooter from '../../../../components/SimpleFooter';

/**
 * V1 real estate page: client-side voice demo (drawer + floating button).
 * Current /industries/realestate uses askable-ws widget.
 */
export default function V1RealEstatePage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <RealEstateHero useAskableWsWidget={false} />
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
