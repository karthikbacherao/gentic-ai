import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import WmAppShell from '@/components/WmAppShell';

export const metadata: Metadata = {
  title: 'Workflow Manager',
  description: 'Gentic Phase 1 — workflow definitions, Markdown editor, observability stubs',
};

export default function RootLayout(props: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>
        <WmAppShell>{props.children}</WmAppShell>
      </body>
    </html>
  );
}
