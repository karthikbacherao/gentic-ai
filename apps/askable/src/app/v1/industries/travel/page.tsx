'use client';

import React from 'react';
import { Box } from '@mui/material';
import TravelHero from '../../../../components/industries/travel/TravelHero';
import DeploymentSteps from '../../../../components/industries/travel/DeploymentSteps';
import IndustryChallenges from '../../../../components/industries/travel/IndustryChallenges';
import TravelFeatures from '../../../../components/industries/travel/TravelFeatures';
import ROISection from '../../../../components/industries/travel/ROISection';
import FinalCTA from '../../../../components/industries/travel/FinalCTA';
import SimpleFooter from '../../../../components/SimpleFooter';

/**
 * V1 travel page: client-side voice demo (drawer + floating button).
 * Current /industries/travel uses askable-ws widget.
 */
export default function V1TravelPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <TravelHero useAskableWsWidget={false} />
      <DeploymentSteps />
      <IndustryChallenges />
      <TravelFeatures />
      <ROISection />
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}
