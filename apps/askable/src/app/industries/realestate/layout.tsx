import type { Metadata } from 'next';
import { realEstateMetadata } from '../../page-metadata';

export const metadata: Metadata = realEstateMetadata;

export default function RealEstateLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
