import React from 'react';
import { Box } from '@mui/material';
import ImmediateEngagementSection from '@/components/homepage-v2/ImmediateEngagementSection';
import MegaMenuNavbar from '@/components/homepage-v2/MegaMenuNavbar';
import HomepageV3Footer from '@/components/homepage-v3/HomepageV3Footer';
import { askableHomepageV3Footer, askableHomepageV3Nav } from '@/cms/askable-homepage-v3';

export default function ContactPageRoute() {
  return (
    <Box>
      <Box sx={{ position: 'sticky', top: 0, zIndex: 50 }}>
        <MegaMenuNavbar />
      </Box>
      <ImmediateEngagementSection option="a" mode="contact" />
      <HomepageV3Footer
        columns={askableHomepageV3Nav.megaMenu}
        brandLabel={askableHomepageV3Nav.brandLabel}
        links={askableHomepageV3Footer}
      />
    </Box>
  );
}

