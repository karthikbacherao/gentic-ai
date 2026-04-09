import type { Metadata } from 'next';
import { PlaygroundPageClient } from './PlaygroundPageClient';

type PageProps = { params: Promise<{ agentId: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { agentId } = await params;
  return {
    title: `Agent playground · ${agentId}`,
    description: 'Try Askable website voice agents (askable-ws) with tunable voice and detection settings.',
  };
}

export default async function PlaygroundAgentPage({ params }: PageProps) {
  const { agentId } = await params;
  return <PlaygroundPageClient routeAgentId={decodeURIComponent(agentId)} />;
}
