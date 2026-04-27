import type { Metadata } from 'next';
import { bfsiMetadata } from '../../page-metadata';
import { getAskableServiceSchema } from '@/lib/utils/seo';

export const metadata: Metadata = bfsiMetadata;

export default function BFSILayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const serviceSchema = getAskableServiceSchema({
    name: 'Lead Qualification Agent for BFSI',
    description:
      'Askable by Gentic AI provides a security-first voice AI platform for BFSI teams to automate customer support and lead qualification workflows.',
    areaServed: 'IN',
    urlPath: '/industries/bfsi',
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceSchema) }} />
      {children}
    </>
  );
}
