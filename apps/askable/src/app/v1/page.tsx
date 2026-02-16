'use client';

import React from 'react';
import { Box } from '@mui/material';
import MainHero from '../../components/MainHero';
import SolutionsOverview from '../../components/SolutionsOverview';
import IndustryFocus from '../../components/IndustryFocus';
import UseCases from '../../components/UseCases';
import KeyCapabilities from '../../components/KeyCapabilities';
import BusinessImpact from '../../components/BusinessImpact';
import WaitlistSignup from '../../components/WaitlistSignup';
import SimpleFooter from '../../components/SimpleFooter';

/**
 * V1 homepage: client-side voice demo (VoiceDemoDrawer + FloatingVoiceButton).
 * Current/main homepage uses askable-ws widget (see app/page.tsx).
 */
export default function V1HomePage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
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
