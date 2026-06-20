'use client';

import * as React from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';

export default function OperatorAuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  React.useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return <AIAgentDashboardSkeleton />;
  }

  return <>{children}</>;
}
