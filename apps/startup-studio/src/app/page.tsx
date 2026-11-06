import { Footer } from '@/components/landing/Footer';
import { LandingPage } from '@/components/landing';

/**
 * Server page composition: interactive landing (client) + SEO/agent footer SSR content.
 */
export default function HomePage() {
  return (
    <>
      <LandingPage />
      <Footer />
    </>
  );
}
