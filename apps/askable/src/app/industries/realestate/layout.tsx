import type { Metadata } from 'next';
import { realEstateMetadata } from '../../page-metadata';
import { getAskableServiceSchema } from '@/lib/utils/seo';

export const metadata: Metadata = realEstateMetadata;

export default function RealEstateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const serviceSchema = getAskableServiceSchema({
    name: 'Lead Qualification Agent for Indian Real Estate',
    description:
      'Askable by Gentic AI enables real estate teams to qualify leads, coordinate site visits, and automate high-volume inquiry handling with voice AI.',
    areaServed: 'IN',
    urlPath: '/industries/realestate',
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      {children}
    </>
  );
}
