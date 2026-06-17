import { Suspense } from 'react';
import { Preview } from '@repo/ui/dashboard/ai-agent';
import { AIAgentDashboardSkeleton } from '@/lib/db';

interface AgentDetailPageProps {
  params: Promise<{
    agentId: string;
  }>;
}

export default async function AgentDetailPage({ params }: AgentDetailPageProps) {
  const { agentId } = await params;

  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <Preview agentId={agentId} />
    </Suspense>
  );
}
