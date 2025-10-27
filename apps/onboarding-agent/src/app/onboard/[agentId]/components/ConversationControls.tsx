'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Paper,
  InputAdornment,
  Typography,
} from '@mui/material';
import {
  Send,
  Mic,
  MicOff,
  VolumeUp,
  VolumeOff,
} from '@mui/icons-material';

interface Question {
  id: string;
  order: number;
  question: string;
  type: string;
  isRequired: boolean;
  placeholder?: string;
  helpText?: string;
  options?: Array<{ label: string; value: string }>;
  displayConfig: {
    title: string;
    subtitle: string;
    visual: string;
  };
  slotName: string;
  slotType: string;
}

interface ConversationControlsProps {
  currentQuestion: Question | null;
  onUserInput: (input: string) => void;
  onVoiceToggle: () => void;
  isListening: boolean;
  isSpeaking: boolean;
  isConnected: boolean;
  brandColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
  voiceError: string | null;
}

export function ConversationControls({
  currentQuestion,
  onUserInput,
  onVoiceToggle,
  isListening,
  isSpeaking,
  isConnected,
  brandColors,
  voiceError,
}: ConversationControlsProps) {
  const [inputValue, setInputValue] = useState('');
  const [useTextMode, setUseTextMode] = useState(false); // default voice-first
  const autoStartedRef = useRef(false);

  // Auto-start voice when connected the first time (voice-first UX)
  useEffect(() => {
    if (isConnected && !isSpeaking && !isListening && !useTextMode && !autoStartedRef.current) {
      autoStartedRef.current = true;
      onVoiceToggle();
    }
  }, [isConnected, isSpeaking, isListening, useTextMode, onVoiceToggle]);

  const handleSubmit = () => {
    if (inputValue.trim()) {
      onUserInput(inputValue.trim());
      setInputValue('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const getPlaceholderText = () => {
    if (!currentQuestion) return 'Type your response...';
    
    switch (currentQuestion.type) {
      case 'email':
        return 'Enter your email address...';
      case 'phone':
        return 'Enter your phone number...';
      case 'options':
        return 'Select an option above or type your answer...';
      default:
        return currentQuestion.placeholder || 'Type your answer...';
    }
  };

  const getVoiceButtonColor = () => {
    if (isListening) return brandColors.accent;
    if (isSpeaking) return brandColors.secondary;
    return brandColors.primary;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
      }}
    >
      {/* Status Indicator */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 1,
        }}
      >
        {!isConnected && (
          <>
            <Typography
              variant="body2"
              sx={{
                color: '#ef4444',
                fontWeight: 500,
              }}
            >
              Connecting to voice service...
            </Typography>
          </>
        )}
        {isConnected && isSpeaking && (
          <>
            <VolumeUp sx={{ color: brandColors.secondary, fontSize: '1.2rem' }} />
            <Typography
              variant="body2"
              sx={{
                color: brandColors.secondary,
                fontWeight: 500,
              }}
            >
              Agent is speaking...
            </Typography>
          </>
        )}
        {isConnected && isListening && (
          <>
            <Mic sx={{ color: brandColors.accent, fontSize: '1.2rem' }} />
            <Typography
              variant="body2"
              sx={{
                color: brandColors.accent,
                fontWeight: 500,
              }}
            >
              Listening for your response...
            </Typography>
          </>
        )}
        {isConnected && !isSpeaking && !isListening && (
          <Typography
            variant="body2"
            sx={{
              color: '#6b7280',
              fontWeight: 500,
            }}
          >
            Ready to help
          </Typography>
        )}
      </Box>

      {/* Input Controls */}
      <Paper
        elevation={2}
        sx={{
          p: 2,
          borderRadius: 3,
          backgroundColor: 'white',
          border: `2px solid ${brandColors.primary}20`,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 2,
          }}
        >
          {/* Voice Toggle Button */}
          <IconButton
            onClick={onVoiceToggle}
            disabled={isSpeaking || !isConnected}
            sx={{
              backgroundColor: getVoiceButtonColor() + '20',
              color: getVoiceButtonColor(),
              border: `2px solid ${getVoiceButtonColor()}40`,
              '&:hover': {
                backgroundColor: getVoiceButtonColor() + '30',
                transform: 'scale(1.05)',
              },
              '&:disabled': {
                backgroundColor: '#f3f4f6',
                color: '#9ca3af',
                border: '2px solid #e5e7eb',
              },
              transition: 'all 0.2s ease-in-out',
            }}
          >
            {isListening ? (
              <Mic sx={{ fontSize: '1.5rem' }} />
            ) : (
              <MicOff sx={{ fontSize: '1.5rem' }} />
            )}
          </IconButton>

          {/* Text Input (hidden by default; shown when user switches to text) */}
          {useTextMode && (
            <TextField
              fullWidth
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={getPlaceholderText()}
              disabled={isSpeaking || !isConnected}
              multiline
              maxRows={3}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={handleSubmit}
                      disabled={!inputValue.trim() || isSpeaking || !isConnected}
                      sx={{
                        color: brandColors.primary,
                        '&:hover': {
                          backgroundColor: brandColors.primary + '10',
                          transform: 'scale(1.1)',
                        },
                        '&:disabled': {
                          color: '#9ca3af',
                        },
                        transition: 'all 0.2s ease-in-out',
                      }}
                    >
                      <Send />
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 3,
                  fontSize: '1rem',
                  '& fieldset': {
                    borderColor: brandColors.primary + '40',
                  },
                  '&:hover fieldset': {
                    borderColor: brandColors.primary + '60',
                  },
                  '&.Mui-focused fieldset': {
                    borderColor: brandColors.primary,
                  },
                  '&.Mui-disabled': {
                    backgroundColor: '#f9fafb',
                  },
                },
              }}
            />
          )}
        </Box>

        {/* Subtle text/voice mode switch */}
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 1 }}>
          {!useTextMode ? (
            <Typography
              variant="caption"
              sx={{ color: '#6b7280', cursor: 'pointer', textDecoration: 'underline' }}
              onClick={() => setUseTextMode(true)}
            >
              Use text instead
            </Typography>
          ) : (
            <Typography
              variant="caption"
              sx={{ color: '#6b7280', cursor: 'pointer', textDecoration: 'underline' }}
              onClick={() => {
                setUseTextMode(false);
                // Resume voice immediately when switching back to voice
                if (isConnected && !isListening && !isSpeaking) {
                  onVoiceToggle();
                }
              }}
            >
              Back to voice
            </Typography>
          )}
        </Box>

        {/* Help Text */}
        {currentQuestion?.helpText && (
          <Typography
            variant="caption"
            sx={{
              color: '#6b7280',
              mt: 1,
              display: 'block',
              textAlign: 'center',
            }}
          >
            {currentQuestion.helpText}
          </Typography>
        )}
      </Paper>

      {/* Error Display */}
      {voiceError && (
        <Typography
          variant="caption"
          sx={{
            color: '#ef4444',
            textAlign: 'center',
            display: 'block',
            mb: 1,
          }}
        >
          Voice Error: {voiceError}
        </Typography>
      )}

      {/* Instructions */}
      <Typography
        variant="caption"
        sx={{
          color: '#9ca3af',
          textAlign: 'center',
          display: 'block',
        }}
      >
        {!isConnected
          ? 'Connecting to voice service...'
          : isListening
          ? 'Speak clearly into your microphone'
          : useTextMode
          ? 'Type your response and press Enter to submit'
          : 'Click the microphone to start speaking or use text instead'}
      </Typography>
    </Box>
  );
}
