import type { Metadata } from 'next';
import ArchivedDemoRouteBanner from '@/components/demo/ArchivedDemoRouteBanner';

export const metadata: Metadata = {
  title: 'Website Agent Dashboard (archived)',
  description: 'Archived demo tree — use the Gentic operator console at root URLs.',
};

export default function WebsiteAgentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ minHeight: '100vh' }}>
      <ArchivedDemoRouteBanner treeLabel="/website-agent" />
      {children}
    </div>
  );
}
