import * as React from 'react';
import { redirect } from 'next/navigation';
import StarterShell from '@/components/StarterShell';
import { getSessionUser } from '@/lib/auth/session';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) {
    redirect('/login?next=/app');
  }

  return <StarterShell user={user}>{children}</StarterShell>;
}
