import React from 'react';
import { demoLandingMetadata } from './metadata';
import DemoLandingStructuredData from './DemoLandingStructuredData';

export const metadata = demoLandingMetadata;

export default function DemoLandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <DemoLandingStructuredData />
      {children}
    </>
  );
}
