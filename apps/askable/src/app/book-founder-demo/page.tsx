import type { Metadata } from 'next';
import BookDemoView from '@/components/book-demo/BookDemoView';
import { askableBookDemoCms, resolveCalendlyBookingUrl } from '@/cms/askable-book-demo';

export const metadata: Metadata = {
  title: `${askableBookDemoCms.title} | Askable`,
  description: askableBookDemoCms.metaDescription,
  robots: { index: true, follow: true },
};

export default function BookFounderDemoPage() {
  // Resolve on the server so Cloud Run runtime NEXT_PUBLIC_* is available
  // (client bundles only see values present at next build time).
  const calendlyUrl = resolveCalendlyBookingUrl();
  return <BookDemoView calendlyUrl={calendlyUrl} />;
}
