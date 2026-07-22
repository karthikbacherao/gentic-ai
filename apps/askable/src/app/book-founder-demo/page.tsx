import type { Metadata } from 'next';
import BookDemoView from '@/components/book-demo/BookDemoView';
import { askableBookDemoCms } from '@/cms/askable-book-demo';

export const metadata: Metadata = {
  title: `${askableBookDemoCms.title} | Askable`,
  description: askableBookDemoCms.metaDescription,
  robots: { index: true, follow: true },
};

export default function BookFounderDemoPage() {
  return <BookDemoView />;
}
