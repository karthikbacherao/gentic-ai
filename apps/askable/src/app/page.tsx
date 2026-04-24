import React from 'react';
import HomepageV1 from '@/components/homepage-v1/HomepageV1';

/**
 * Default homepage: v1 (legacy MainHero + sections).
 * New marketing homepage: /v2 (?option=a|b).
 */
export default function HomePage() {
  return <HomepageV1 />;
}
