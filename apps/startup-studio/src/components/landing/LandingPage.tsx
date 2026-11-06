'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import { logTelemetry, TELEMETRY_EVENTS } from '@/lib/analytics/telemetry';
import { useWaitlistFlow } from '@/lib/waitlist/useWaitlistFlow';
import { HeroSection } from './HeroSection';
import { MethodologySection } from './MethodologySection';
import { NavBar } from './NavBar';
import { ProblemSolutionSection } from './ProblemSolutionSection';
import { ProductPreview } from './ProductPreview';

export function LandingPage() {
  const flow = useWaitlistFlow();

  React.useEffect(() => {
    void logTelemetry(TELEMETRY_EVENTS.pageViewed, { path: '/' });
  }, []);

  const handleNavCta = () => {
    if (flow.isSubmitted && flow.flowStep === 'qualify') {
      const card = document.getElementById('launchos-waitlist-card');
      card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (flow.flowStep === 'confirm') {
      const confirmation = document.getElementById('launchos-waitlist-confirmation');
      confirmation?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    flow.focusCapture();
  };

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <NavBar onCtaClick={handleNavCta} />
      <HeroSection flow={flow} />
      <ProductPreview />
      <ProblemSolutionSection />
      <MethodologySection />
    </Box>
  );
}
