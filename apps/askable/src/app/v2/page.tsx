import React from 'react';
import HomepageV2 from '@/components/homepage-v2/HomepageV2';
import { resolveHomepageV2Option } from '@/components/homepage-v2/version';

type V2HomePageProps = {
  searchParams?: Promise<{
    option?: string;
  }>;
};

/**
 * Askable homepage v2 (A/B via ?option=a | ?option=b, default a).
 */
export default async function V2HomePage({ searchParams }: V2HomePageProps) {
  const params = await searchParams;
  const option = resolveHomepageV2Option(params?.option);
  return <HomepageV2 option={option} />;
}
