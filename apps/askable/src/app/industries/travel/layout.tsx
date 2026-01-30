import type { Metadata } from 'next';
import { travelMetadata } from '../../page-metadata';

export const metadata: Metadata = travelMetadata;

export default function TravelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
