import OperatorAgentDetailPage from '@/components/operator/OperatorAgentDetailPage';

interface AgentDetailPageProps {
  params: Promise<{
    agentId: string;
  }>;
}

export default async function AgentDetailPage({ params }: AgentDetailPageProps) {
  const { agentId } = await params;
  return <OperatorAgentDetailPage agentId={agentId} />;
}
