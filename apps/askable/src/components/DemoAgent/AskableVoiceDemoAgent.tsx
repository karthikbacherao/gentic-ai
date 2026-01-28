"use client";
import React from 'react';
import { Container, Stack, Typography, Box, Select, MenuItem, FormControl, InputLabel } from '@mui/material';
import { Mic, MicOff } from '@mui/icons-material';
import { useGeminiLiveText } from '@/lib/hooks/useGeminiLive';
import { ASKABLE_DEMO_MODEL_ID, ASKABLE_NATIVE_AUDIO_MODEL_ID } from '@/lib/config/ai';
import { useGeminiLiveVoice } from '@/lib/hooks/useGeminiLiveVoice';
import { useGeminiLiveNative } from '@/lib/hooks/useGeminiLiveNative';
import { AppTheme } from '@repo/themes/common';
import { logger } from '@/lib/utils/logger';
import { useSearchParams } from 'next/navigation';
import { trackMicClick } from '@/lib/utils/analytics';

const languages = [
  { code: 'en-IN', name: 'English (India)', instruction: 'Speak in English (India)' },
  { code: 'en-US', name: 'English (US)', instruction: 'Speak in English (US)' },
  { code: 'en-GB', name: 'English (UK)', instruction: 'Speak in English (UK)' },
  { code: 'hi-IN', name: 'Hindi', instruction: 'Speak in Hindi' },
  { code: 'mr-IN', name: 'Marathi', instruction: 'Speak in Marathi' },
  { code: 'ta-IN', name: 'Tamil', instruction: 'Speak in Tamil' },
  { code: 'te-IN', name: 'Telugu', instruction: 'Speak in Telugu' },
  { code: 'bn-IN', name: 'Bengali', instruction: 'Speak in Bengali' },
  { code: 'kn-IN', name: 'Kannada', instruction: 'Speak in Kannada' },
  { code: 'ml-IN', name: 'Malayalam', instruction: 'Speak in Malayalam' },
  { code: 'de-DE', name: 'German', instruction: 'Speak in German' },
  { code: 'th-TH', name: 'Thai', instruction: 'Speak in Thai' },
];

export interface AskableVoiceDemoAgentProps {
  hideTitle?: boolean;
  buildContext?: (languageShort?: string) => string; // Custom context builder
  agentTitle?: string; // Custom title for the agent (e.g., "Urban-Tek Voice Demo")
  initialPrompt?: string; // Custom initial prompt to send
  themeId?: string;
  defaultLanguage?: string; // Default language code in BCP-47 format (e.g., 'en-US', 'en-GB', 'en-IN', 'hi-IN')
}

export default function AskableVoiceDemoAgent({ 
  hideTitle = false,
  buildContext,
  agentTitle,
  initialPrompt,
  themeId,
  defaultLanguage,
}: AskableVoiceDemoAgentProps = {}) {
  const searchParams = useSearchParams();
  
  // Engine configuration: check search param first, then env, then default to 'native'
  const engineParam = searchParams?.get('engine') as 'live' | 'native' | null;
  const envEngine = process.env.NEXT_PUBLIC_ASKABLE_ENGINE as 'live' | 'native' | undefined;
  const ENGINE: 'live' | 'native' = engineParam || envEngine || 'native';
  
  // Determine initial language: use defaultLanguage prop if provided, otherwise default to 'en-IN' (BCP-47)
  // Normalize language codes to BCP-47 format
  const initialLanguage = React.useMemo(() => {
    if (defaultLanguage) {
      // Check if the defaultLanguage exists in our languages list (exact match)
      const languageExists = languages.some(lang => lang.code === defaultLanguage);
      if (languageExists) {
        return defaultLanguage;
      }
      // If not found, try to find a matching language with region code
      // For example, if 'en' is provided, try to find 'en-IN', 'en-US', etc.
      const baseLanguage = defaultLanguage.split('-')[0];
      const matchingLanguage = languages.find(lang => lang.code.startsWith(`${baseLanguage}-`));
      if (matchingLanguage) {
        return matchingLanguage.code;
      }
      // If still not found, try exact base language match
      const baseLanguageExists = languages.some(lang => lang.code === baseLanguage);
      if (baseLanguageExists) {
        return baseLanguage;
      }
    }
    // Default to en-IN (BCP-47 format for Indian English)
    return 'en-IN';
  }, [defaultLanguage]);
  
  const [answer, setAnswer] = React.useState<string | null>(null);
  const [hasGreeted, setHasGreeted] = React.useState<boolean>(false);
  const [selectedLanguage, setSelectedLanguage] = React.useState<string>(initialLanguage);
  const [agentDisplayState, setAgentDisplayState] = React.useState<'Connecting...' | 'Listening' | 'Speaking' | 'Submitting email address...' | 'Done' | 'Click mic to start'>('Click mic to start');
  const [isLanguageChanging, setIsLanguageChanging] = React.useState<boolean>(false);

  // Live (current) hook
  const { status: liveStatus, responseText, error: liveError, connect: liveConnect, disconnect: liveDisconnect, sendText, sendRealtimeMedia, sendAudioStreamEnd } = useGeminiLiveText(ASKABLE_DEMO_MODEL_ID, selectedLanguage);
  // Native audio hook (client-safe)
  const { status: nativeStatus, error: nativeError, connect: nativeConnect, waitForTurn, sendTurns, close: nativeClose, sendRealtimeMedia: nativeSendRealtimeMedia, sendAudioStreamEnd: nativeSendAudioStreamEnd, responseText: nativeResponseText, resumeAudio, sendInitialPrompt, stopAllPlayback, isSpeaking: nativeIsSpeaking } = useGeminiLiveNative({
    model: `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`.startsWith('models/') ? `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`.replace('models/models/', 'models/') : `models/${ASKABLE_NATIVE_AUDIO_MODEL_ID}`,
    language: selectedLanguage,
    onDisplayStateChange: setAgentDisplayState,
    buildContext, // Pass custom context builder if provided
  });
  const { isRecording, start: startVoiceRecording, stop: stopVoiceRecording, status: voiceStatus, error: voiceError } = useGeminiLiveVoice({ 
    onChunk: (() => {
      // Buffer small chunks for native to form larger frames with lower latency
      const nativeBuffer: Blob[] = [];
      let nativeTimer: number | null = null;
      const flushNative = () => {
        if (nativeBuffer.length === 0) return;
        const combined = new Blob(nativeBuffer, { type: 'audio/pcm' });
        //console.debug('[AskableVoiceDemo] Flushing native buffered media', { chunks: nativeBuffer.length, size: combined.size });
        nativeBuffer.length = 0;
        nativeSendRealtimeMedia(combined);
      };
      return (blob: Blob) => {
        if (ENGINE === 'live') {
          sendRealtimeMedia(blob);
          return;
        }
        // Native: accumulate up to ~4 chunks or 100ms window
        nativeBuffer.push(blob);
        if (nativeBuffer.length >= 4) {
          flushNative();
        } else {
          if (nativeTimer) window.clearTimeout(nativeTimer);
          nativeTimer = window.setTimeout(flushNative, 100);
        }
      };
    })()
  });

  const resolvedThemeId = React.useMemo(() => themeId || 'dashboard', [themeId]);

  // Track previous language to detect changes for native engine
  const previousLanguageRef = React.useRef<string | null>(null);

  // Manage lifecycle per engine (configured locally)
  React.useEffect(() => {
    if (ENGINE === 'live') {
      liveConnect();
      return () => {
        liveDisconnect();
      };
    } else {
      // Native: connect lazily; do not send turns automatically here
      nativeConnect();
      return () => {
        nativeClose();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reconnect native engine when language changes
  React.useEffect(() => {
    if (ENGINE !== 'native') return;

    // Skip on initial mount: initialize ref without reconnecting
    if (previousLanguageRef.current === null) {
      previousLanguageRef.current = selectedLanguage;
      return;
    }

    // Only reconnect when language actually changes
    if (previousLanguageRef.current === selectedLanguage) return;

    previousLanguageRef.current = selectedLanguage;

    // Set language changing flag to prevent mic clicks during reconnection
    setIsLanguageChanging(true);

    // Close existing session and reconnect with new language
    (async () => {
      try {
        await nativeClose();
      } catch (e) {
        logger.error('[AskableVoiceDemo] Error closing native session on language change', e);
      }
      try {
        await nativeConnect();
        // Reset UI state for new language session
        setAgentDisplayState('Click mic to start');
        setAnswer(null);
        setHasGreeted(false);
        // Note: We'll clear the flag when connection status becomes 'open' (see useEffect below)
      } catch (e) {
        logger.error('[AskableVoiceDemo] Error reconnecting native session on language change', e);
        // Clear flag even on error to prevent blocking
        setIsLanguageChanging(false);
      }
    })();
  }, [ENGINE, selectedLanguage, nativeClose, nativeConnect]);

  // Clear language changing flag when connection is ready (for native engine)
  React.useEffect(() => {
    if (ENGINE === 'native' && isLanguageChanging && nativeStatus === 'open') {
      logger.debug('[AskableVoiceDemo] Language change complete - connection ready');
      setIsLanguageChanging(false);
    }
  }, [ENGINE, isLanguageChanging, nativeStatus]);

  React.useEffect(() => {
    if (responseText && responseText.length > 0) {
      setAnswer(responseText);
    }
  }, [responseText]);

  // Auto-send audioStreamEnd after 2 seconds of recording
  React.useEffect(() => {
    if (isRecording) {
      const timeout = setTimeout(() => {
        if (ENGINE === 'live') {
          sendAudioStreamEnd();
        } else {
          nativeSendAudioStreamEnd();
        }
      }, 2000);
      return () => clearTimeout(timeout);
    }
  }, [isRecording, sendAudioStreamEnd, nativeSendAudioStreamEnd, ENGINE]);

  // Reflect native text into unified answer
  React.useEffect(() => {
    if (ENGINE === 'native' && nativeResponseText) {
      setAnswer(nativeResponseText);
    }
  }, [ENGINE, nativeResponseText]);

  // Update display state based on agent speaking
  React.useEffect(() => {
    if (ENGINE === 'native') {
      // Don't override tool call states
      if (agentDisplayState === 'Submitting email address...' || agentDisplayState === 'Done') {
        return;
      }
      // When agent starts speaking, transition from "Connecting..." to "Speaking"
      if (nativeIsSpeaking) {
        if (agentDisplayState === 'Connecting...' || agentDisplayState === 'Listening') {
          setAgentDisplayState('Speaking');
        }
      }
      // When agent stops speaking and we're recording, set to "Listening"
      else if (!nativeIsSpeaking && isRecording && agentDisplayState === 'Speaking') {
        setAgentDisplayState('Listening');
      }
      // If we're recording but agent hasn't spoken yet, keep "Connecting..." until they do
      else if (!nativeIsSpeaking && isRecording && agentDisplayState === 'Click mic to start') {
        setAgentDisplayState('Connecting...');
      }
    }
  }, [ENGINE, nativeIsSpeaking, isRecording, agentDisplayState]);

  // Simple status display based on agentDisplayState
  const getStatusInfo = React.useMemo(() => {
    // Show language changing status if in progress
    if (isLanguageChanging) {
      return {
        text: 'Changing language...',
        color: 'rgba(255, 255, 255, 0.7)',
        bg: 'rgba(156, 163, 175, 0.2)',
      };
    }
    
    const stateText = agentDisplayState;
    let color = 'rgba(255, 255, 255, 0.5)';
    let bg = 'rgba(255, 255, 255, 0.1)';
    
    if (stateText === 'Speaking') {
      color = '#22c1c3';
      bg = 'rgba(34, 193, 195, 0.2)';
    } else if (stateText === 'Listening') {
      color = '#FF6B6B';
      bg = 'rgba(255, 107, 107, 0.2)';
    } else if (stateText === 'Submitting email address...' || stateText === 'Done') {
      color = 'rgba(255, 255, 255, 0.7)';
      bg = 'rgba(255, 255, 255, 0.15)';
    }
    
    return { text: stateText, color, bg };
  }, [agentDisplayState, isLanguageChanging]);

  const handleVoiceToggle = React.useCallback(() => {
    // Prevent mic clicks while language is changing
    if (isLanguageChanging) {
      logger.debug('[AskableVoiceDemo] Mic click ignored - language change in progress');
      return;
    }

    // For native engine, ensure connection is ready before starting recording
    if (ENGINE === 'native' && !isRecording && nativeStatus !== 'open') {
      logger.debug('[AskableVoiceDemo] Mic click ignored - connection not ready', { nativeStatus });
      return;
    }

    // Track mic click event
    trackMicClick(isRecording);
    
    if (ENGINE === 'live') {
      if (isRecording) {
        stopVoiceRecording();
        sendAudioStreamEnd();
        setAgentDisplayState('Click mic to start');
      } else {
        setAgentDisplayState('Connecting...');
        // Small delay to show "Connecting..." before starting recording
        setTimeout(() => {
          startVoiceRecording();
          // Don't set to "Listening" yet - wait for agent to speak first
        }, 100);
        if (!hasGreeted) {
          setTimeout(() => {
            const greeting = initialPrompt || "You're now connected with the user. Start by introducing yourself.";
            sendText(greeting);
            setHasGreeted(true);
          }, 1000);
        }
      }
    } else {
      // Native engine: stream mic audio and end when toggled off
      if (isRecording) {
        stopVoiceRecording();
        nativeSendAudioStreamEnd();
        setAgentDisplayState('Click mic to start');
      } else {
        setAgentDisplayState('Connecting...');
        // Ensure output audio context is resumed on user gesture and interrupt current playback
        try { resumeAudio(); } catch {}
        try { stopAllPlayback(); } catch {}
        // Small delay to show "Connecting..." before starting recording
        setTimeout(() => {
          startVoiceRecording();
          // Don't set to "Listening" yet - wait for agent to speak first
        }, 100);
        if (!hasGreeted) {
          setTimeout(() => {
            // Send initial system prompt before greeting
            try { sendInitialPrompt(); } catch {}
            setHasGreeted(true);
          }, 1000);
        }
      }
    }
  }, [isRecording, startVoiceRecording, stopVoiceRecording, sendAudioStreamEnd, liveStatus, voiceStatus, sendText, hasGreeted, sendTurns, waitForTurn, nativeStatus, nativeSendAudioStreamEnd, resumeAudio, sendInitialPrompt, stopAllPlayback, ENGINE, isLanguageChanging]);

  return (
    <AppTheme themeId={resolvedThemeId} disableCustomTheme={false}>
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
                disabled={isLanguageChanging}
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

            {/* Engine is configured in-file; no selector UI */}

            {/* Single Interactive Microphone */}
            <Box
              onClick={handleVoiceToggle}
              sx={{
                position: 'relative',
                width: { xs: 120, sm: 150, md: 180 },
                height: { xs: 120, sm: 150, md: 180 },
                borderRadius: '50%',
                background: isLanguageChanging
                  ? 'linear-gradient(45deg, #9ca3af, #6b7280)'
                  : isRecording 
                  ? 'linear-gradient(45deg, #FF6B6B, #FF8E53)' 
                  : 'linear-gradient(45deg, #22c1c3, #0ea5e9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isLanguageChanging ? 'not-allowed' : 'pointer',
                mb: 1,
                opacity: isLanguageChanging ? 0.6 : 1,
                boxShadow: isRecording 
                  ? '0 8px 32px rgba(255, 107, 107, 0.4)' 
                  : '0 8px 32px rgba(34, 193, 195, 0.4)',
                transition: 'all 0.3s ease',
                animation: isRecording || isLanguageChanging ? 'none' : 'glow 2s ease-in-out infinite alternate',
                '@keyframes glow': {
                  '0%': {
                    boxShadow: '0 0 20px rgba(34, 193, 195, 0.5), 0 0 40px rgba(34, 193, 195, 0.3)',
                  },
                  '100%': {
                    boxShadow: '0 0 30px rgba(34, 193, 195, 0.8), 0 0 60px rgba(34, 193, 195, 0.5)',
                  },
                },
                '&:hover': {
                  transform: isLanguageChanging ? 'none' : 'scale(1.05)',
                  boxShadow: isLanguageChanging 
                    ? '0 8px 32px rgba(156, 163, 175, 0.4)'
                    : isRecording 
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
                background: getStatusInfo.bg,
                border: `1px solid ${getStatusInfo.color}40`,
                backdropFilter: 'blur(10px)',
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: getStatusInfo.color,
                  animation: (isRecording || nativeIsSpeaking || (ENGINE === 'live' && liveStatus === 'open' && answer)) ? 'pulse 1.5s ease-in-out infinite' : 'none',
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
                {getStatusInfo.text}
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
                disabled={isLanguageChanging}
              >
                {languages.map((lang) => (
                  <MenuItem key={lang.code} value={lang.code}>
                    {lang.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Engine is configured in-file; no selector UI */}

            {/* Single Interactive Microphone */}
            <Box
              onClick={handleVoiceToggle}
              sx={{
                position: 'relative',
                width: { xs: 150, sm: 200, md: 250 },
                height: { xs: 150, sm: 200, md: 250 },
                borderRadius: '50%',
                background: isLanguageChanging
                  ? 'linear-gradient(45deg, #9ca3af, #6b7280)'
                  : isRecording 
                  ? 'linear-gradient(45deg, #FF6B6B, #FF8E53)' 
                  : 'linear-gradient(45deg, #22c1c3, #0ea5e9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: isLanguageChanging ? 'not-allowed' : 'pointer',
                mb: 2,
                opacity: isLanguageChanging ? 0.6 : 1,
                boxShadow: isRecording 
                  ? '0 8px 32px rgba(255, 107, 107, 0.4)' 
                  : '0 8px 32px rgba(34, 193, 195, 0.4)',
                transition: 'all 0.3s ease',
                animation: isRecording || isLanguageChanging ? 'none' : 'glow 2s ease-in-out infinite alternate',
                '@keyframes glow': {
                  '0%': {
                    boxShadow: '0 0 20px rgba(34, 193, 195, 0.5), 0 0 40px rgba(34, 193, 195, 0.3)',
                  },
                  '100%': {
                    boxShadow: '0 0 30px rgba(34, 193, 195, 0.8), 0 0 60px rgba(34, 193, 195, 0.5)',
                  },
                },
                '&:hover': {
                  transform: isLanguageChanging ? 'none' : 'scale(1.05)',
                  boxShadow: isLanguageChanging 
                    ? '0 8px 32px rgba(156, 163, 175, 0.4)'
                    : isRecording 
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
                background: getStatusInfo.bg,
                border: `1px solid ${getStatusInfo.color}40`,
                backdropFilter: 'blur(10px)',
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: getStatusInfo.color,
                  animation: (isRecording || nativeIsSpeaking || (ENGINE === 'live' && liveStatus === 'open' && answer)) ? 'pulse 1.5s ease-in-out infinite' : 'none',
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
                {getStatusInfo.text}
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