import type { Metadata } from 'next';
import { travelMetadata } from '../../page-metadata';
import { getAskableServiceSchema } from '@/lib/utils/seo';

export const metadata: Metadata = travelMetadata;

export default function TravelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const serviceSchema = getAskableServiceSchema({
    name: 'Customer Support Agent for Travel Operators',
    description:
      'Askable by Gentic AI helps travel operators and OTAs automate disruption handling, rebooking, and high-intent support conversations with voice AI.',
    areaServed: 'Global',
    urlPath: '/industries/travel',
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      {children}
    </>
  );
}
