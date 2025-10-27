"use client";
import React from 'react';
import { Container, Stack, Typography } from '@mui/material';
import { AskableQnA } from '@repo/ui/components/AskableQnA';
import { VoiceOrb } from '@repo/ui/components/VoiceOrb';
import { useSpeech } from '@repo/lib/hooks/useSpeech';
import { useGeminiLiveText } from '@/lib/hooks/useGeminiLive';
import { useGeminiLiveTextV2 } from '@/lib/hooks/useGeminiLiveTextV2';
import { useGeminiLiveVoice } from '@repo/lib/hooks/useGeminiLiveVoice';
import { AppTheme } from '@repo/themes/common';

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

export default function AskableVoiceDemoAgent() {
  const [answer, setAnswer] = React.useState<string | null>(null);
  const { isSpeaking } = useSpeech();
  const { status, responseText, error, connect, disconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd, getKnowledgeBasedFollowUps } = useGeminiLiveText('gemini-2.0-flash-live-001');
  const { isRecording, start: startVoiceRecording, stop: stopVoiceRecording, toggle: toggleVoiceRecording, status: voiceStatus, error: voiceError } = useGeminiLiveVoice({ 
    onChunk: (blob) => sendRealtimeMedia(blob) 
  });

  const [themeId] = React.useState<string>('dashboard');
  const [showVideos] = React.useState<boolean>(true);
  const [showFollowups] = React.useState<boolean>(true);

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
    console.debug('[AskableVoiceDemo] Voice toggle clicked', { isRecording, voiceStatus, liveStatus: status });
    if (isRecording) {
      stopVoiceRecording();
      sendAudioStreamEnd();
    } else {
      startVoiceRecording();
    }
  }, [isRecording, startVoiceRecording, stopVoiceRecording, sendAudioStreamEnd, voiceStatus, status]);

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
    'What can Askable do?',
    'How does voice AI work?',
    'Can I customize the appearance?',
    'What languages are supported?',
    'How do I integrate Askable?'
  ];

  const demoVideos = [
    { id: '1', title: 'Getting Started with Askable', thumbnailUrl: 'https://placehold.co/96x64', url: 'https://example.com/video1' },
    { id: '2', title: 'Voice AI Demo', thumbnailUrl: 'https://placehold.co/96x64', url: 'https://example.com/video2' },
    { id: '3', title: 'Customization Guide', thumbnailUrl: 'https://placehold.co/96x64', url: 'https://example.com/video3' }
  ];

  const spacingVariant = getSpacingForTheme(themeId);

  return (
    <AppTheme themeId={themeId} disableCustomTheme={false}>
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Stack spacing={2}>
          <Typography variant="h5" fontWeight={600}>Askable Voice Demo</Typography>
          <Typography variant="body1" color="text.secondary">
            Experience Askable's AI-powered voice assistant. Click the microphone to start a voice conversation or type your questions below.
          </Typography>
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
