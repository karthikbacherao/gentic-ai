import dynamic from 'next/dynamic';

const VoiceExperience = dynamic(
  () =>
    import('@/components/Widget/AskableVoiceWidgetExperience').then(
      (mod) => mod.AskableVoiceWidgetExperience,
    ),
  { ssr: false },
);

type WidgetVoicePageProps = {
  searchParams?: {
    agentId?: string;
    theme?: string;
  };
};

export const dynamic = 'force-dynamic';

export default function WidgetVoicePage({ searchParams }: WidgetVoicePageProps) {
  const agentId =
    typeof searchParams?.agentId === 'string' ? searchParams.agentId : undefined;
  const themeId =
    typeof searchParams?.theme === 'string' ? searchParams.theme : undefined;

  return (
    <main
      style={{
        margin: 0,
        padding: 0,
        minHeight: '100vh',
        backgroundColor: 'transparent',
      }}
    >
      <VoiceExperience agentId={agentId} themeId={themeId} />
    </main>
  );
}


