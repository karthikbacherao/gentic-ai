import React from 'react';
import { Box } from '@mui/material';
import HeroSection from './HeroSection';
import TelephonySection from './TelephonySection';
import AgentTemplateSection from './AgentTemplateSection';
import ValueArchitectureSection from './ValueArchitectureSection';
import DemoSplitSection from './DemoSplitSection';
import TrustSignalsSection from './TrustSignalsSection';
import FeatureSplitSection from './FeatureSplitSection';
import SocialProofSection from './SocialProofSection';
import PricingPreviewSection from './PricingPreviewSection';
import FAQSection from './FAQSection';
import FinalCTASection from './FinalCTASection';
import type { HomepageV2Option } from './version';
import FeaturesSection from '@/app/homepage-2/homepage/FeaturesSection';
import IndustrySolutionsSection from '@/app/homepage-2/homepage/IndustrySolutionsSection';
import IndustryGridSection from '@/app/homepage-2/homepage/IndustryGridSection';
import {
  askableHomepageV3Deployment,
  askableHomepageV3Footer,
  askableHomepageV3Nav,
  askableHomepageV3PricingPreview,
} from '@/cms/askable-homepage-v3';
import HomepageV3DeploymentProcess from '@/components/homepage-v3/HomepageV3DeploymentProcess';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import HomepageV3PricingPreview from '@/components/homepage-v3/HomepageV3PricingPreview';
import TrustSecuritySafetySection from './TrustSecuritySafetySection';
import HomepageSsrContent from '@/components/homepage-v2/HomepageSsrContent';

type HomepageV2Props = {
  option: HomepageV2Option;
};

export default function HomepageV2({ option }: HomepageV2Props) {
  return (
    <Box sx={{ margin: 0, padding: 0, overflowX: 'hidden' }}>
      <HeroSection option={option} />
      <TelephonySection />
      <AgentTemplateSection option={option} />
      <IndustrySolutionsSection />
      <ValueArchitectureSection option={option} />
      {/*
      <IndustryGridSection />
      <DemoSplitSection />
      <TrustSignalsSection />
      <FeatureSplitSection />
      <SocialProofSection />
      <PricingPreviewSection />
      <FAQSection />
      <FeaturesSection />
      */}
      <HomepageV3DeploymentProcess content={askableHomepageV3Deployment} />
      <HomepageV3PricingPreview content={askableHomepageV3PricingPreview} />
      <TrustSecuritySafetySection />
      <FinalCTASection />
      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      >
        <HomepageSsrContent />
      </HomepageV3Footer>
    </Box>
  );
}
