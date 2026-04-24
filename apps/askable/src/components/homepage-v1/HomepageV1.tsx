'use client';

import React from 'react';
import { Box } from '@mui/material';
import MainHero from '../MainHero';
import SolutionsOverview from '../SolutionsOverview';
import IndustryFocus from '../IndustryFocus';
import UseCases from '../UseCases';
import KeyCapabilities from '../KeyCapabilities';
import BusinessImpact from '../BusinessImpact';
import WaitlistSignup from '../WaitlistSignup';
import SimpleFooter from '../SimpleFooter';

export default function HomepageV1() {
  return (
    <Box sx={{ margin: 0, padding: 0, overflowX: 'hidden' }}>
      <MainHero useAskableWsWidget={false} />
      <SolutionsOverview />
      <IndustryFocus />
      <UseCases />
      <KeyCapabilities />
      <BusinessImpact />
      <WaitlistSignup />
      <SimpleFooter />
    </Box>
  );
}
