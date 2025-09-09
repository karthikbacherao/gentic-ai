import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Website Agent Dashboard',
  description: 'Manage and configure your website AI agents',
};

export default function WebsiteAgentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ minHeight: '100vh' }}>
      {children}
    </div>
  );
} 