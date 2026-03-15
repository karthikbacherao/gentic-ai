'use client';

import React from 'react';
import { Box } from '@mui/material';
import Script from 'next/script';
import MainHero from '../components/MainHero';
import SolutionsOverview from '../components/SolutionsOverview';
import IndustryFocus from '../components/IndustryFocus';
import UseCases from '../components/UseCases';
import KeyCapabilities from '../components/KeyCapabilities';
import BusinessImpact from '../components/BusinessImpact';
import WaitlistSignup from '../components/WaitlistSignup';
import SimpleFooter from '../components/SimpleFooter';

export default function HomePage() {
  const apiBaseUrl =
    process.env.NODE_ENV === 'production'
      ? 'https://askable.gentic.in'
      : typeof window !== 'undefined'
        ? window.location.origin
        : 'http://localhost:3000';

  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <MainHero useAskableWsWidget />
      <SolutionsOverview />
      <IndustryFocus />
      <UseCases />
      <KeyCapabilities />
      <BusinessImpact />
      <WaitlistSignup />
      <SimpleFooter />
      <Script
        src="/versions/dev/askable-ws.js"
        data-api-base-url={apiBaseUrl}
        data-site-id="askable-homepage"
        data-widget-type="ws"
        crossOrigin="anonymous"
        strategy="afterInteractive"
      />
    </Box>
  );
}