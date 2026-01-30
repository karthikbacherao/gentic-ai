import type { Metadata } from 'next';
import { ecommerceMetadata } from '../../page-metadata';

export const metadata: Metadata = ecommerceMetadata;

export default function EcommerceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
