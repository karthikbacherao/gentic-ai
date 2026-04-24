import React from 'react';
import HomepageV2 from '@/components/homepage-v2/HomepageV2';
import { resolveHomepageV2Option } from '@/components/homepage-v2/version';

type V2HomePageProps = {
  searchParams?: {
    option?: string;
  };
};

/**
 * Askable homepage v2 (A/B via ?option=a | ?option=b, default a).
 */
export default function V2HomePage({ searchParams }: V2HomePageProps) {
  const option = resolveHomepageV2Option(searchParams?.option);
  return <HomepageV2 option={option} />;
}
