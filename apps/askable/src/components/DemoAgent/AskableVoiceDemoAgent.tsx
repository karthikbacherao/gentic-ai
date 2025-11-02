"use client";
import React from 'react';
import { Container, Stack, Typography, Box, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { Mic, MicOff } from '@mui/icons-material';
import { useGeminiLiveText } from '@/lib/hooks/useGeminiLive';
import { ASKABLE_DEMO_MODEL_ID } from '@/lib/config/ai';
import { useGeminiLiveVoice } from '@/lib/hooks/useGeminiLiveVoice';
import { AppTheme } from '@repo/themes/common';

const languages = [
  { code: 'en', name: 'English', instruction: 'Speak in English' },
  { code: 'hi', name: 'Hindi', instruction: 'Speak in Hindi' },
  { code: 'mr', name: 'Marathi', instruction: 'Speak in Marathi' },
  { code: 'ta', name: 'Tamil', instruction: 'Speak in Tamil' },
  { code: 'te', name: 'Telugu', instruction: 'Speak in Telugu' },
  { code: 'bn', name: 'Bengali', instruction: 'Speak in Bengali' },
  { code: 'kn', name: 'Kannada', instruction: 'Speak in Kannada' },
  { code: 'ml', name: 'Malayalam', instruction: 'Speak in Malayalam' },
];

export default function AskableVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const [answer, setAnswer] = React.useState<string | null>(null);
  const [hasGreeted, setHasGreeted] = React.useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = React.useState<string>('en');
  const { status, responseText, error, connect, disconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd } = useGeminiLiveText(ASKABLE_DEMO_MODEL_ID, selectedLanguage);
  const { isRecording, start: startVoiceRecording, stop: stopVoiceRecording, status: voiceStatus, error: voiceError } = useGeminiLiveVoice({ 
    onChunk: (blob) => sendRealtimeMedia(blob) 
  });

  const [themeId] = React.useState<string>('dashboard');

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
        console.debug('[AskableVoiceDemo] Auto-sending audioStreamEnd after timeout');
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
      // Automatically greet the user when starting recording (only once)
      if (!hasGreeted) {
        setTimeout(() => {
          const greeting = "You're now connected with the user. Start by introducing yourself.";
          sendText(greeting);
          setHasGreeted(true);
        }, 1000); // Wait 1 second for the recording to start
      }
    }
  }, [isRecording, startVoiceRecording, stopVoiceRecording, sendAudioStreamEnd, voiceStatus, status, sendText, hasGreeted]);

  return (
    <AppTheme themeId={themeId} disableCustomTheme={false}>
      {hideTitle ? (
        <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
          <Stack spacing={3} alignItems="center" sx={{ width: '100%', maxWidth: 500 }}>
            {/* Language Selector */}
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: 'white' }}>Language</InputLabel>
              <Select
                value={selectedLanguage}
                label="Language"
                onChange={(e) => setSelectedLanguage(e.target.value)}
                sx={{
                  color: 'white',
                  '& .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'rgba(255, 255, 255, 0.3)',
                  },
                  '&:hover .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'rgba(255, 255, 255, 0.5)',
                  },
                  '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                    borderColor: 'white',
                  },
                  '& .MuiSvgIcon-root': {
                    color: 'white',
                  },
                }}
                MenuProps={{
                  PaperProps: {
                    sx: {
                      bgcolor: 'rgba(0, 0, 0, 0.8)',
                      backdropFilter: 'blur(10px)',
                      '& .MuiMenuItem-root': {
                        color: 'white',
                        '&:hover': {
                          bgcolor: 'rgba(255, 255, 255, 0.1)',
                        },
                        '&.Mui-selected': {
                          bgcolor: 'rgba(255, 255, 255, 0.2)',
                        },
                      },
                    },
                  },
                }}
              >
                {languages.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Single Interactive Microphone */}
            <Box
              onClick={handleVoiceToggle}
              sx={{
                position: 'relative',
                width: { xs: 120, sm: 150, md: 180 },
                height: { xs: 120, sm: 150, md: 180 },
                borderRadius: '50%',
                background: isRecording 
                  ? 'linear-gradient(45deg, #FF6B6B, #FF8E53)' 
                  : 'linear-gradient(45deg, #22c1c3, #0ea5e9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                mb: 1,
                boxShadow: isRecording 
                  ? '0 8px 32px rgba(255, 107, 107, 0.4)' 
                  : '0 8px 32px rgba(34, 193, 195, 0.4)',
                transition: 'all 0.3s ease',
                animation: isRecording ? 'none' : 'glow 2s ease-in-out infinite alternate',
                '@keyframes glow': {
                  '0%': {
                    boxShadow: '0 0 20px rgba(34, 193, 195, 0.5), 0 0 40px rgba(34, 193, 195, 0.3)',
                  },
                  '100%': {
                    boxShadow: '0 0 30px rgba(34, 193, 195, 0.8), 0 0 60px rgba(34, 193, 195, 0.5)',
                  },
                },
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: isRecording 
                    ? '0 12px 40px rgba(255, 107, 107, 0.6)' 
                    : '0 12px 40px rgba(34, 193, 195, 0.6)',
                },
              }}
            >
              {isRecording ? (
                <MicOff sx={{ fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' }, color: 'white' }} />
              ) : (
                <Mic sx={{ fontSize: { xs: '2rem', sm: '2.5rem', md: '3rem' }, color: 'white' }} />
              )}
            </Box>

            {/* Status Indicator */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                borderRadius: 2,
                background: isRecording 
                  ? 'rgba(255, 107, 107, 0.2)' 
                  : status === 'open' && answer 
                    ? 'rgba(34, 193, 195, 0.2)' 
                    : 'rgba(255, 255, 255, 0.1)',
                border: `1px solid ${isRecording 
                  ? 'rgba(255, 107, 107, 0.3)' 
                  : status === 'open' && answer 
                    ? 'rgba(34, 193, 195, 0.3)' 
                    : 'rgba(255, 255, 255, 0.2)'}`,
                backdropFilter: 'blur(10px)',
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: isRecording 
                    ? '#FF6B6B' 
                    : status === 'open' && answer 
                      ? '#22c1c3' 
                      : 'rgba(255, 255, 255, 0.5)',
                  animation: isRecording || (status === 'open' && answer) ? 'pulse 1.5s ease-in-out infinite' : 'none',
                  '@keyframes pulse': {
                    '0%': { opacity: 1, transform: 'scale(1)' },
                    '50%': { opacity: 0.5, transform: 'scale(1.2)' },
                    '100%': { opacity: 1, transform: 'scale(1)' },
                  },
                }}
              />
              <Typography
                variant="body2"
                sx={{
                  color: 'white',
                  fontSize: { xs: '0.75rem', sm: '0.85rem' },
                  fontWeight: 500,
                }}
              >
                {isRecording 
                  ? 'Listening' 
                  : status === 'open' && answer 
                    ? 'Speaking' 
                    : hasGreeted 
                      ? 'Ready' 
                      : 'Click mic to start'}
              </Typography>
            </Box>

            {/* Answer Display */}
            {false && (
              <Box
                sx={{
                  mt: 2,
                  p: 2,
                  borderRadius: 2,
                  background: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  maxWidth: '100%',
                  width: '100%',
                  maxHeight: '200px',
                  overflow: 'auto',
                }}
              >
                <Typography variant="body2" color="white" sx={{ whiteSpace: 'pre-wrap', fontSize: '0.9rem' }}>
                  {answer}
                </Typography>
              </Box>
            )}
          </Stack>
        </Box>
      ) : (
        <Container maxWidth="md" sx={{ py: 4 }}>
          <Stack spacing={3} alignItems="center" sx={{ minHeight: '60vh', justifyContent: 'center' }}>
            <Typography variant="h4" fontWeight={600} textAlign="center" sx={{ mb: 1 }}>
              Askable Voice Demo
            </Typography>
            
            <Typography variant="h6" textAlign="center" color="text.secondary" sx={{ mb: 2, maxWidth: 600 }}>
              Experience Askable's AI-powered voice assistant. Click the microphone to start a voice conversation.
            </Typography>

            {/* Language Selector */}
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Language</InputLabel>
              <Select
                value={selectedLanguage}
                label="Language"
                onChange={(e) => setSelectedLanguage(e.target.value)}
              >
                {languages.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Single Interactive Microphone */}
            <Box
              onClick={handleVoiceToggle}
              sx={{
                position: 'relative',
                width: { xs: 150, sm: 200, md: 250 },
                height: { xs: 150, sm: 200, md: 250 },
                borderRadius: '50%',
                background: isRecording 
                  ? 'linear-gradient(45deg, #FF6B6B, #FF8E53)' 
                  : 'linear-gradient(45deg, #22c1c3, #0ea5e9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                mb: 2,
                boxShadow: isRecording 
                  ? '0 8px 32px rgba(255, 107, 107, 0.4)' 
                  : '0 8px 32px rgba(34, 193, 195, 0.4)',
                transition: 'all 0.3s ease',
                animation: isRecording ? 'none' : 'glow 2s ease-in-out infinite alternate',
                '@keyframes glow': {
                  '0%': {
                    boxShadow: '0 0 20px rgba(34, 193, 195, 0.5), 0 0 40px rgba(34, 193, 195, 0.3)',
                  },
                  '100%': {
                    boxShadow: '0 0 30px rgba(34, 193, 195, 0.8), 0 0 60px rgba(34, 193, 195, 0.5)',
                  },
                },
                '&:hover': {
                  transform: 'scale(1.05)',
                  boxShadow: isRecording 
                    ? '0 12px 40px rgba(255, 107, 107, 0.6)' 
                    : '0 12px 40px rgba(34, 193, 195, 0.6)',
                },
              }}
            >
              {isRecording ? (
                <MicOff sx={{ fontSize: { xs: '2.5rem', sm: '3rem', md: '4rem' }, color: 'white' }} />
              ) : (
                <Mic sx={{ fontSize: { xs: '2.5rem', sm: '3rem', md: '4rem' }, color: 'white' }} />
              )}
            </Box>

            {/* Status Indicator */}
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                px: 2,
                py: 1,
                borderRadius: 2,
                background: isRecording 
                  ? 'rgba(255, 107, 107, 0.2)' 
                  : status === 'open' && answer 
                    ? 'rgba(34, 193, 195, 0.2)' 
                    : 'rgba(255, 255, 255, 0.1)',
                border: `1px solid ${isRecording 
                  ? 'rgba(255, 107, 107, 0.3)' 
                  : status === 'open' && answer 
                    ? 'rgba(34, 193, 195, 0.3)' 
                    : 'rgba(255, 255, 255, 0.2)'}`,
                backdropFilter: 'blur(10px)',
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: isRecording 
                    ? '#FF6B6B' 
                    : status === 'open' && answer 
                      ? '#22c1c3' 
                      : 'rgba(255, 255, 255, 0.5)',
                  animation: isRecording || (status === 'open' && answer) ? 'pulse 1.5s ease-in-out infinite' : 'none',
                  '@keyframes pulse': {
                    '0%': { opacity: 1, transform: 'scale(1)' },
                    '50%': { opacity: 0.5, transform: 'scale(1.2)' },
                    '100%': { opacity: 1, transform: 'scale(1)' },
                  },
                }}
              />
              <Typography
                variant="body2"
                sx={{
                  color: 'white',
                  fontSize: { xs: '0.8rem', sm: '0.9rem' },
                  fontWeight: 500,
                }}
              >
                {isRecording 
                  ? 'Listening' 
                  : status === 'open' && answer 
                    ? 'Speaking' 
                    : hasGreeted 
                      ? 'Ready' 
                      : 'Click mic to start'}
              </Typography>
            </Box>

            {/* Answer Display */}
            { false && (
              <Box
                sx={{
                  mt: 2,
                  p: 3,
                  borderRadius: 2,
                  background: 'rgba(255, 255, 255, 0.1)',
                  backdropFilter: 'blur(10px)',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  maxWidth: '100%',
                  width: '100%',
                  maxHeight: '300px',
                  overflow: 'auto',
                }}
              >
                <Typography variant="body1" color="white" sx={{ whiteSpace: 'pre-wrap' }}>
                  {answer}
                </Typography>
              </Box>
            )}
          </Stack>
        </Container>
      )}
    </AppTheme>
  );
}