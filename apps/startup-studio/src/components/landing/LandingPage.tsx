'use client';

import * as React from 'react';
import Box from '@mui/material/Box';
import { useSearchParams } from 'next/navigation';
import { getLandingCopy, resolveLandingIcp } from '@/cms/launchos-landing';
import { captureCampaignAttributionFromLocation } from '@/lib/analytics/campaign-attribution';
import { logTelemetry, TELEMETRY_EVENTS } from '@/lib/analytics/telemetry';
import { useWaitlistFlow } from '@/lib/waitlist/useWaitlistFlow';
import { HeroSection } from './HeroSection';
import { MethodologySection } from './MethodologySection';
import { NavBar } from './NavBar';
import { ProblemSolutionSection } from './ProblemSolutionSection';
import { ProductPreview } from './ProductPreview';
import { ProductVideoSection } from './ProductVideoSection';
import { SeoAeoSection } from './SeoAeoSection';

export function LandingPage() {
  const searchParams = useSearchParams();
  const icp = React.useMemo(
    () => resolveLandingIcp(searchParams.get('utm_icp')),
    [searchParams],
  );
  const copy = React.useMemo(() => getLandingCopy(icp), [icp]);
  const flow = useWaitlistFlow(copy);

  React.useEffect(() => {
    captureCampaignAttributionFromLocation();
    void logTelemetry(TELEMETRY_EVENTS.pageViewed, { path: '/', utmIcp: icp });
  }, [icp]);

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
      <NavBar onCtaClick={handleNavCta} copy={copy} />
      <HeroSection flow={flow} copy={copy} />
      <ProductVideoSection />
      <ProductPreview key={copy.icp} copy={copy} />
      <ProblemSolutionSection copy={copy} />
      <MethodologySection copy={copy} />
      <SeoAeoSection />
    </Box>
  );
}
