'use client';

import React from 'react';
import { Box } from '@mui/material';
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
      <RealEstateHero />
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

