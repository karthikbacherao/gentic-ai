import { Suspense } from 'react';
import { Preview } from "@repo/ui/dashboard/ai-agent";
import { AIAgentDashboardSkeleton } from '@/lib/db';

interface AgentPageProps {
  params: Promise<{
    'agent-id': string;
  }>;
}

export default async function AgentPage({ params }: AgentPageProps) {
  const { 'agent-id': agentId } = await params;
  
  return (
    <Suspense fallback={<AIAgentDashboardSkeleton />}>
      <Preview agentId={agentId} />
    </Suspense>
  );
} 