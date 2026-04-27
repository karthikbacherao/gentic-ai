import React from 'react';
import type { Metadata } from 'next';
import { Box } from '@mui/material';
import ImmediateEngagementSection from '@/components/homepage-v2/ImmediateEngagementSection';
import AIConsultationRequestForm from '@/components/contact/AIConsultationRequestForm';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';
import { createAskablePageMetadata } from '@/lib/utils/seo';

export const metadata: Metadata = createAskablePageMetadata({
  title: 'AI Consultation Request | Askable by Gentic AI',
  description:
    'Contact Askable by Gentic AI for a startup-fast consultation on secure, privacy-first voice AI workflows and roadmap alignment.',
  pathName: '/contact',
}).metadata;

export default function ContactPageRoute() {
  return (
    <Box>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>
      <ImmediateEngagementSection option="a" mode="contact" />
      <AIConsultationRequestForm />
      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        brandSubscript={askableHomepageV3Nav.brandSubscript}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}

