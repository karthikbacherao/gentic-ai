'use client';

import React from 'react';
import type { HomepageV2Option } from './version';
import HeroV1 from './hero-v1/HeroV1';
import HeroV2 from './hero-v2/HeroV2';

type HeroSectionProps = {
  option: HomepageV2Option;
};

export default function HeroSection({ option }: HeroSectionProps) {
  if (option === 'b') return <HeroV2 />;
  return <HeroV1 />;
}
