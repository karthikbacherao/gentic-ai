import { WebsiteAgentDashboard } from "@repo/ui/dashboard/website-agent";

interface AgentPageProps {
  params: Promise<{
    'agent-id': string;
  }>;
}

export default async function AgentPage({ params }: AgentPageProps) {
  const { 'agent-id': agentId } = await params;
  
  return (
    <WebsiteAgentDashboard 
      agentId={agentId}
      selectedPage="preview"
    />
  );
} 