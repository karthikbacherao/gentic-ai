import * as React from 'react';
import { Suspense } from 'react';
import { LaunchOsLoginPage } from '@/components/dashboard/LaunchOsLoginPage';

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LaunchOsLoginPage />
    </Suspense>
  );
}
