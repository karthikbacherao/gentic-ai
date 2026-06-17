import { Suspense } from 'react';
import { AIAgentDashboardSkeleton } from '@/lib/db';
import SecurityEncryptionClient from '../security-encryption-client';

export default function EncryptionPage() {
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <SecurityEncryptionClient />
    </Suspense>
  );
}
