import type { Metadata } from 'next';
import './globals.css';
import { loadExperimentBrief } from '@/lib/config';

export async function generateMetadata(): Promise<Metadata> {
  const brief = loadExperimentBrief();
  const firstSeo = brief.arms[0]?.copy.seo;
  const title = firstSeo?.title || brief.title;
  const description = firstSeo?.description || brief.title;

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
  return (
    <html lang={loadExperimentBrief().locale || 'en'}>
      <body>{children}</body>
    </html>
  );
}