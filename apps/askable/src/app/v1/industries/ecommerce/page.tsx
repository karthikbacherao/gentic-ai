'use client';

import React from 'react';
import { Box } from '@mui/material';
import EcommerceHero from '../../../../components/industries/ecommerce/EcommerceHero';
import DeploymentSteps from '../../../../components/industries/ecommerce/DeploymentSteps';
import IndustryChallenges from '../../../../components/industries/ecommerce/IndustryChallenges';
import EcommerceFeatures from '../../../../components/industries/ecommerce/EcommerceFeatures';
import ROISection from '../../../../components/industries/ecommerce/ROISection';
import FinalCTA from '../../../../components/industries/ecommerce/FinalCTA';
import SimpleFooter from '../../../../components/SimpleFooter';

/**
 * V1 e-commerce page: client-side voice demo (drawer + floating button).
 * Current /industries/ecommerce uses askable-ws widget.
 */
export default function V1EcommercePage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <EcommerceHero useAskableWsWidget={false} />
      <DeploymentSteps />
      <IndustryChallenges />
      <EcommerceFeatures />
      <ROISection />
      <FinalCTA />
      <SimpleFooter />
    </Box>
  );
}
