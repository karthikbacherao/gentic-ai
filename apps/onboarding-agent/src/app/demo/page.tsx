import React from 'react';
import Link from 'next/link';

export const dynamic = 'error';

export default function DemoPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <h1>Onboarding Agent Demo</h1>
        <p>Click below to try the onboarding agent.</p>
        <Link href="/onboard/test-agent">Go to Onboarding</Link>
      </div>
    </div>
  );
}
