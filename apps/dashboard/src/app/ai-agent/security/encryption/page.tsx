import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/ui/loading-states';
import { OperatorSecurityEncryptionPage } from '@/components/operator/operator-shell-pages';

export default function SecurityEncryptionPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <OperatorSecurityEncryptionPage />
    </Suspense>
  );
}
