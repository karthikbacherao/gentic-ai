import type { Metadata } from 'next';
import './globals.css';
import { AppProviders } from '@/components/AppProviders';
import { loadExperimentBrief } from '@/lib/config';

// Brief is file/env-injected per deploy; avoid brittle static prerender for /_not-found.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const brief = loadExperimentBrief();
  const firstSeo = brief.arms[0]?.copy?.seo;
  const title = firstSeo?.title || brief.title || 'Beta Waitlist';
  const description = firstSeo?.description || brief.title || 'Painted-door demand test';

  return {
    title: { default: title, template: `%s · ${brief.title}` },
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const brief = loadExperimentBrief();
  return (
    <html lang={brief.locale || 'en'}>
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
