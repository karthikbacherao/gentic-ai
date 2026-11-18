import * as React from 'react';
import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import StarterLoginPage from '@/components/StarterLoginPage';
import { getSessionUser } from '@/lib/auth/session';

export default async function LoginRoute() {
  const user = await getSessionUser();
  if (user) {
    redirect('/app');
  }

  return (
    <Suspense>
      <StarterLoginPage />
    </Suspense>
  );
}
