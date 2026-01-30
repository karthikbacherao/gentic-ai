import type { Metadata } from 'next';
import { bfsiMetadata } from '../../page-metadata';

export const metadata: Metadata = bfsiMetadata;

export default function BFSILayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
