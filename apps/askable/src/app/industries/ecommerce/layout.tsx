import type { Metadata } from 'next';
import { ecommerceMetadata } from '../../page-metadata';
import { getAskableServiceSchema } from '@/lib/utils/seo';

export const metadata: Metadata = ecommerceMetadata;

export default function EcommerceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const serviceSchema = getAskableServiceSchema({
    name: 'Customer Support Agent for E-commerce',
    description:
      'Askable by Gentic AI delivers a voice AI platform for e-commerce teams to automate support, order queries, and conversion-focused assistance.',
    areaServed: 'Global',
    urlPath: '/industries/ecommerce',
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      {children}
    </>
  );
}
