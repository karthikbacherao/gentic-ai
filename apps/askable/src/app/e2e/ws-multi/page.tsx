import { notFound } from 'next/navigation';
import { WsMultiE2EHarnessClient } from './WsMultiE2EHarnessClient';

type PageProps = {
  searchParams: Promise<{ layout?: string; mode?: string; mock?: string; workflow?: string; liveVideo?: string }>;
};

export default async function WsMultiE2EPage({ searchParams }: PageProps) {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  const params = await searchParams;
  const layout = params.layout === 'chat' ? 'chat' : 'panel';
  const interactionMode = params.mode === 'voice' ? 'voice' : 'text';
  const mockTransport = params.mock === '1';
  const seedWorkflow = params.workflow === '1';
  const enableLiveVideo = params.liveVideo === '1';

  return (
    <main style={{ minHeight: '100vh', background: '#f3f4f6' }}>
      <WsMultiE2EHarnessClient
        layout={layout}
        interactionMode={interactionMode}
        mockTransport={mockTransport}
        seedWorkflow={seedWorkflow}
        enableLiveVideo={enableLiveVideo}
      />
    </main>
  );
}
