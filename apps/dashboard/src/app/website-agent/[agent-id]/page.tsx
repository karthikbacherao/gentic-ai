import WebsiteAgentWrapper from "@/components/WebsiteAgentWrapper";

interface AgentPageProps {
  params: Promise<{
    'agent-id': string;
  }>;
}

export default async function AgentPage({ params }: AgentPageProps) {
  const { 'agent-id': agentId } = await params;
  
  return (
    <WebsiteAgentWrapper />
  );
} 