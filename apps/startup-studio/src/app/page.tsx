import { Suspense } from 'react';
import { Footer } from '@/components/landing/Footer';
import { LandingPage } from '@/components/landing';

/**
 * Server page composition: interactive landing (client) + SEO/agent footer SSR content.
 * Suspense wraps LandingPage because it reads utm_icp via useSearchParams.
 */
export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <LandingPage />
      </Suspense>
      <Footer />
    </>
  );
}
