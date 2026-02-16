'use client';

import React from 'react';
import { Box } from '@mui/material';
import BFSIHero from '../../../../components/industries/bfsi/BFSIHero';
import DeploymentSteps from '../../../../components/industries/bfsi/DeploymentSteps';
import IndustryChallenges from '../../../../components/industries/bfsi/IndustryChallenges';
import BFSIFeatures from '../../../../components/industries/bfsi/BFSIFeatures';
import ROISection from '../../../../components/industries/bfsi/ROISection';
import FinalCTA from '../../../../components/industries/bfsi/FinalCTA';
import SimpleFooter from '../../../../components/SimpleFooter';

/**
 * V1 BFSI page: client-side voice demo (drawer + floating button).
 * Current /industries/bfsi uses askable-ws widget.
 */
export default function V1BFSIPage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <BFSIHero useAskableWsWidget={false} />
      <ROISection />
      <DeploymentSteps />
      <IndustryChallenges />
      <BFSIFeatures />
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}
