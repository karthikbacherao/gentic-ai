"use client";
import React from 'react';
import { Container, Stack, Typography } from '@mui/material';
import { AskableQnA } from '@repo/ui/components/AskableQnA';
import { VoiceOrb } from '@repo/ui/components/VoiceOrb';
import { useSpeech } from '@repo/lib/hooks/useSpeech';
import { useGeminiLiveText } from '@repo/lib/hooks/useGeminiLive';
import { useGeminiLiveVoice } from '@repo/lib/hooks/useGeminiLiveVoice';

export default function ChatPage() {
  const [answer, setAnswer] = React.useState<string | null>(null);
  const { isSpeaking } = useSpeech();
  const { status, responseText, error, knowledgeBase, connect, disconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd, getKnowledgeBasedFollowUps } = useGeminiLiveText('gemini-2.0-flash-live-001');
  const { isRecording, start: startVoiceRecording, stop: stopVoiceRecording, toggle: toggleVoiceRecording, status: voiceStatus, error: voiceError } = useGeminiLiveVoice({ 
    onChunk: (blob) => sendRealtimeMedia(blob) 
  });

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

  // Auto-send audioStreamEnd after 2 seconds of recording (voice activity detection)
  React.useEffect(() => {
    if (isRecording) {
      const timeout = setTimeout(() => {
        // eslint-disable-next-line no-console
        console.debug('[ChatPage] Auto-sending audioStreamEnd after timeout');
        sendAudioStreamEnd();
      }, 2000); // 2 seconds timeout

      return () => clearTimeout(timeout);
    }
  }, [isRecording, sendAudioStreamEnd]);

  const handleVoiceToggle = React.useCallback(() => {
    // eslint-disable-next-line no-console
    console.debug('[ChatPage] Voice toggle clicked', { isRecording, voiceStatus, liveStatus: status });
    
    if (isRecording) {
      // eslint-disable-next-line no-console
      console.debug('[ChatPage] Stopping voice recording');
      stopVoiceRecording();
      // Send audioStreamEnd to signal completion of audio input
      sendAudioStreamEnd();
    } else {
      // eslint-disable-next-line no-console
      console.debug('[ChatPage] Starting voice recording');
      startVoiceRecording();
    }
  }, [isRecording, startVoiceRecording, stopVoiceRecording, sendAudioStreamEnd, voiceStatus, status]);

  async function handleSend(text: string) {
    setAnswer(null);
    await sendText(text);
    // responseText will update via hook; mirrored into answer in effect
  }

  // Generate knowledge-based follow-ups when we have an answer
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

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack spacing={2}>
        <Typography variant="h5" fontWeight={600}>Askable Chat</Typography>
        <VoiceOrb isActive={isRecording || status === 'open'} />
        <AskableQnA
          spacing="standard"
          onAsk={handleSend}
          onFollowUp={handleSend}
          onToggleVoice={handleVoiceToggle}
          isRecording={isRecording}
          answer={answer ? { content: answer } : null}
          showFollowUps
          followUps={knowledgeFollowUps.length > 0 ? knowledgeFollowUps : demoFollowUps}
          showVideos
          videos={demoVideos}
        />
      </Stack>
    </Container>
  );
}


