'use client';

import Box from '@mui/material/Box';
import { starterIds } from '@/cms/starter';
import { MarketingAppBar } from '@/components/marketing/MarketingAppBar';
import { MarketingFooter } from '@/components/marketing/MarketingFooter';
import { MarketingSections } from '@/components/marketing/MarketingSections';
import { resolveMarketingAuthHref } from '@/lib/marketing/auth-href';
import type { HomepageCopy } from '@/lib/marketing/homepage-types';
import { starterMarketingChrome } from '@/cms/starter';

type Props = {
  homepage: HomepageCopy;
};

export default function StarterMarketingHome({ homepage }: Props) {
  const productName = homepage.productName || homepage.releaseName || 'Product';
  const hero = homepage.sections.find((section) => section.kind === 'hero');
  const primaryCtaLabel =
    hero?.ctaLabel || starterMarketingChrome.primaryCtaLabel;
  const primaryCtaHref = resolveMarketingAuthHref(
    hero?.ctaHrefHint || starterMarketingChrome.primaryCtaHref,
  );
  const visualSeed = [productName, hero?.headline, hero?.body].filter(Boolean).join(' · ');

  return (
    <Box id={starterIds.marketing.page} sx={{ minHeight: '100vh', bgcolor: 'background.default' }}>
      <MarketingAppBar
        productName={productName}
        primaryCtaLabel={primaryCtaLabel}
        primaryCtaHref={primaryCtaHref}
      />
      <Box component="main">
        <MarketingSections
          productName={productName}
          sections={homepage.sections}
          visualSeed={visualSeed}
        />
      </Box>
      <MarketingFooter productName={productName} />
    </Box>
  );
}
