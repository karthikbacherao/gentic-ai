'use client';

import React from 'react';
import { Box } from '@mui/material';
import {
  HeroSection,
  ROISection,
  FeaturesSection,
  IndustrySolutionsSection,
  IndustryGridSection,
  CTASection,
  FooterSection,
} from './homepage';

export default function HomePage() {
  return (
    <Box
      sx={{
        margin: 0,
        padding: 0,
        overflowX: 'hidden',
      }}
    >
      <HeroSection />
      <ROISection />
      <FeaturesSection />
      <IndustrySolutionsSection />
      <IndustryGridSection />
      <CTASection />
      <FooterSection />
    </Box>
  );
}
