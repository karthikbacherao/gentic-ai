import React from 'react';
import HomepageV2 from '@/components/homepage-v2/HomepageV2';
import { resolveHomepageV2Option } from '@/components/homepage-v2/version';

/**
 * Default homepage: v2.
 * Legacy homepage remains available at /v1.
 */
type HomePageProps = {
  searchParams?: Promise<{
    option?: string;
  }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const option = resolveHomepageV2Option(params?.option);
  return <HomepageV2 option={option} />;
}
