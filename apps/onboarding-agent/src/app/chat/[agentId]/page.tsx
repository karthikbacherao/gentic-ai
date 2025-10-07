"use client";
import React from 'react';
import { useParams } from 'next/navigation';
import { Container, Stack, Typography } from '@mui/material';
import { AskableQnA } from '@repo/ui/components/AskableQnA';
import { VoiceOrb } from '@repo/ui/components/VoiceOrb';
import { useSpeech } from '@repo/lib/hooks/useSpeech';
import { useGeminiLiveText } from '@repo/lib/hooks/useGeminiLive';
import { useGeminiLiveTextV2 } from '@repo/lib/hooks/useGeminiLiveV2';
import { useGeminiLiveVoice } from '@repo/lib/hooks/useGeminiLiveVoice';
import { AppTheme } from '@repo/themes/common';
import { useAuth } from '@/contexts/AuthContext';
import { askbSettings } from '@/lib/db/operations';

function getSpacingForTheme(themeId: string): 'compact' | 'dense' | 'standard' {
  switch (themeId) {
    case 'dashboard':
    case 'grayscale':
    case 'gradient':
      return 'compact';
    case 'radix':
    case 'shadcn':
      return 'dense';
    case 'material':
    case 'base':
    default:
      return 'standard';
  }
}

export default function ChatDynamicPage() {
  const params = useParams<{ agentId: string }>();
  const agentId = params?.agentId;
  const { user, getAuthHeaders } = useAuth();

  const [answer, setAnswer] = React.useState<string | null>(null);
  const { isSpeaking } = useSpeech();
  const { status, responseText, error, knowledgeBase, connect, disconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd, getKnowledgeBasedFollowUps } = useGeminiLiveTextV2('gemini-2.0-flash-live-001', agentId, user?.tenantId);
  //const { status, responseText, error, knowledgeBase, connect, disconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd, getKnowledgeBasedFollowUps } = useGeminiLiveText('gemini-2.0-flash-live-001');
  const { isRecording, start: startVoiceRecording, stop: stopVoiceRecording, toggle: toggleVoiceRecording, status: voiceStatus, error: voiceError } = useGeminiLiveVoice({ 
    onChunk: (blob) => sendRealtimeMedia(blob) 
  });

  const [themeId, setThemeId] = React.useState<string>('dashboard');
  const [customCss, setCustomCss] = React.useState<string>('');
  const [showVideos, setShowVideos] = React.useState<boolean>(true);
  const [showFollowups, setShowFollowups] = React.useState<boolean>(true);

  React.useEffect(() => {
    const headers = getAuthHeaders();
    if (!headers || Object.keys(headers).length === 0) return;
    askbSettings
      .list({ where: { key: { in: ['theme', 'customCss', 'showVideos', 'showFollowups'] } } }, headers)
      .then((rows: any[]) => {
        rows?.forEach((r: any) => {
          console.log(r)
          try {
            const val = JSON.parse(r.value);
            if (r.key === 'theme' && typeof val === 'string') setThemeId(val);
            if (r.key === 'customCss' && typeof val === 'string') setCustomCss(val);
            if (r.key === 'showVideos') setShowVideos(Boolean(val));
            if (r.key === 'showFollowups') setShowFollowups(Boolean(val));
          } catch {}
        });
      })
      .catch(() => {});
  }, [getAuthHeaders]);

  React.useEffect(() => {
    connect();
    return () => {
      disconnect();
    };
  }, [connect, disconnect]);

  React.useEffect(() => {
    if (responseText && responseText.length > 0) {
      setAnswer(responseText);
    }
  }, [responseText]);

  React.useEffect(() => {
    if (isRecording) {
      const timeout = setTimeout(() => {
        console.debug('[ChatPage] Auto-sending audioStreamEnd after timeout');
        sendAudioStreamEnd();
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [isRecording, sendAudioStreamEnd]);

  const handleVoiceToggle = React.useCallback(() => {
    console.debug('[ChatPage] Voice toggle clicked', { isRecording, voiceStatus, liveStatus: status, agentId });
    if (isRecording) {
      stopVoiceRecording();
      sendAudioStreamEnd();
    } else {
      startVoiceRecording();
    }
  }, [isRecording, startVoiceRecording, stopVoiceRecording, sendAudioStreamEnd, voiceStatus, status, agentId]);

  async function handleSend(text: string) {
    setAnswer(null);
    await sendText(text);
  }

  const [knowledgeFollowUps, setKnowledgeFollowUps] = React.useState<string[]>([]);
  React.useEffect(() => {
    if (answer && getKnowledgeBasedFollowUps) {
      getKnowledgeBasedFollowUps(answer).then(setKnowledgeFollowUps);
    } else {
      setKnowledgeFollowUps([]);
    }
  }, [answer, getKnowledgeBasedFollowUps]);

  const demoFollowUps = [
    'What can you do?',
    'How do I embed the widget?',
    'Can I enable voice?'
  ];

  const demoVideos = [
    { id: '1', title: 'Getting Started', thumbnailUrl: 'https://placehold.co/96x64', url: 'https://example.com/video1' },
    { id: '2', title: 'Customize Chat', thumbnailUrl: 'https://placehold.co/96x64', url: 'https://example.com/video2' }
  ];

  const spacingVariant = getSpacingForTheme(themeId);

  return (
    <AppTheme themeId={themeId} disableCustomTheme={false}>
      {customCss ? <style dangerouslySetInnerHTML={{ __html: customCss }} /> : null}
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={2}>
          <Typography variant="h5" fontWeight={600}>Askable Chat {agentId ? `- ${agentId}` : ''}</Typography>
          <VoiceOrb isActive={isRecording || status === 'open'} />
          <AskableQnA
            spacing={spacingVariant}
            onAsk={handleSend}
            onFollowUp={handleSend}
            onToggleVoice={handleVoiceToggle}
            isRecording={isRecording}
            answer={answer ? { content: answer } : null}
            showFollowUps={showFollowups}
            followUps={knowledgeFollowUps.length > 0 ? knowledgeFollowUps : demoFollowUps}
            showVideos={showVideos}
            videos={demoVideos}
          />
        </Stack>
      </Container>
    </AppTheme>
  );
}
