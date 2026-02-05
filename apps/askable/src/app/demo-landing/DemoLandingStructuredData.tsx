import React from 'react';
import { demoLandingJsonLd } from './metadata';

export default function DemoLandingStructuredData() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(demoLandingJsonLd) }}
    />
  );
}
