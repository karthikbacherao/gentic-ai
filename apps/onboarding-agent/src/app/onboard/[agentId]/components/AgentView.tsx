'use client';

import React from 'react';
import {
  Box,
  Typography,
  Avatar,
  LinearProgress,
  Paper,
  Stack,
  Chip,
  Button,
} from '@mui/material';
import { Mic, MicOff, VolumeUp, PlayArrow } from '@mui/icons-material';

interface AgentConfig {
  id: string;
  name: string;
  description: string;
  configuration: {
    personality: string;
    tone: string;
    language: string;
    voiceEnabled: boolean;
    videoEnabled: boolean;
  };
  avatarUrl: string | null;
  videoUrl: string | null;
  brandColors: {
    primary: string;
    secondary: string;
    accent: string;
  };
}

interface AgentViewProps {
  agentConfig: AgentConfig;
  currentStep: number;
  totalSteps: number;
  isListening: boolean;
  isSpeaking: boolean;
  isConnected: boolean;
  collectedData: Record<string, any>;
  agentResponse: string;
  voiceError: string | null;
  onTestVoice?: () => void;
}

export function AgentView({
  agentConfig,
  currentStep,
  totalSteps,
  isListening,
  isSpeaking,
  isConnected,
  collectedData,
  agentResponse,
  voiceError,
  onTestVoice,
}: AgentViewProps) {
  const progress = totalSteps > 0 ? Math.min(100, (currentStep / totalSteps) * 100) : 0;
  
  // Debug logging removed to avoid console spam

  return (
    <Paper
      elevation={2}
      sx={{
        height: '100%',
        p: 3,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'white',
        borderRadius: 3,
        border: `2px solid ${agentConfig.brandColors.primary}20`,
      }}
    >
      {/* Agent Avatar */}
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          mb: 3,
        }}
      >
        <Box
          sx={{
            position: 'relative',
            mb: 2,
          }}
        >
          <Avatar
            src={agentConfig.avatarUrl || undefined}
            sx={{
              width: 120,
              height: 120,
              backgroundColor: agentConfig.brandColors.primary,
              fontSize: '3rem',
              border: `4px solid ${agentConfig.brandColors.primary}20`,
              // Add speaking animation
              animation: isSpeaking ? 'pulse 1.5s ease-in-out infinite' : 'none',
              '@keyframes pulse': {
                '0%': {
                  transform: 'scale(1)',
                  boxShadow: `0 0 0 0 ${agentConfig.brandColors.primary}40`,
                },
                '70%': {
                  transform: 'scale(1.05)',
                  boxShadow: `0 0 0 10px ${agentConfig.brandColors.primary}00`,
                },
                '100%': {
                  transform: 'scale(1)',
                  boxShadow: `0 0 0 0 ${agentConfig.brandColors.primary}00`,
                },
              },
            }}
          >
            {agentConfig.name.charAt(0)}
          </Avatar>
          
          {/* Voice/Listening Indicator */}
          <Box
            sx={{
              position: 'absolute',
              bottom: 0,
              right: 0,
              backgroundColor: isListening 
                ? agentConfig.brandColors.accent 
                : isSpeaking 
                ? agentConfig.brandColors.secondary 
                : '#6b7280',
              borderRadius: '50%',
              p: 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              border: '2px solid white',
            }}
          >
            {isListening ? (
              <Mic sx={{ color: 'white', fontSize: '1.2rem' }} />
            ) : isSpeaking ? (
              <VolumeUp sx={{ color: 'white', fontSize: '1.2rem' }} />
            ) : (
              <MicOff sx={{ color: 'white', fontSize: '1.2rem' }} />
            )}
          </Box>
        </Box>

        {/* Agent Name & Status */}
        <Typography
          variant="h6"
          sx={{
            fontWeight: 600,
            color: agentConfig.brandColors.primary,
            textAlign: 'center',
            mb: 1,
          }}
        >
          {agentConfig.name}
        </Typography>
        
        <Typography
          variant="body2"
          sx={{
            color: isConnected ? '#6b7280' : '#ef4444',
            textAlign: 'center',
            mb: 2,
          }}
        >
          {!isConnected 
            ? 'Connecting to voice service...' 
            : isListening 
            ? 'Listening...' 
            : isSpeaking 
            ? 'Speaking...' 
            : 'Ready to help'
          }
        </Typography>
        
        {voiceError && (
          <Typography
            variant="caption"
            sx={{
              color: '#ef4444',
              textAlign: 'center',
              mb: 1,
              display: 'block',
            }}
          >
            Voice Error: {voiceError}
          </Typography>
        )}
      </Box>

      {/* Progress Section */}
      <Box sx={{ mb: 3 }}>
        <Box
          sx={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            mb: 1,
          }}
        >
          <Typography
            variant="body2"
            sx={{
              color: '#6b7280',
              fontWeight: 500,
            }}
          >
            Progress
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: agentConfig.brandColors.primary,
              fontWeight: 600,
            }}
          >
            {currentStep} of {totalSteps}
          </Typography>
        </Box>
        
        <LinearProgress
          variant="determinate"
          value={progress}
          sx={{
            height: 8,
            borderRadius: 4,
            backgroundColor: '#e5e7eb',
            '& .MuiLinearProgress-bar': {
              backgroundColor: agentConfig.brandColors.primary,
              borderRadius: 4,
            },
          }}
        />
      </Box>

      {/* Collected Data Summary */}
      {Object.keys(collectedData).length > 0 && (
        <Box sx={{ flex: 1 }}>
          <Typography
            variant="body2"
            sx={{
              color: '#6b7280',
              fontWeight: 500,
              mb: 2,
            }}
          >
            Information Collected
          </Typography>
          
          <Stack spacing={1}>
            {Object.entries(collectedData).map(([key, value]) => (
              <Box
                key={key}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  p: 1,
                  backgroundColor: '#f8fafc',
                  borderRadius: 2,
                }}
              >
                <Typography
                  variant="caption"
                  sx={{
                    color: '#6b7280',
                    textTransform: 'capitalize',
                    fontWeight: 500,
                  }}
                >
                  {key.replace('_', ' ')}
                </Typography>
                <Chip
                  label={String(value)}
                  size="small"
                  sx={{
                    backgroundColor: agentConfig.brandColors.primary + '20',
                    color: agentConfig.brandColors.primary,
                    fontWeight: 500,
                    fontSize: '0.75rem',
                  }}
                />
              </Box>
            ))}
          </Stack>
        </Box>
      )}

      {/* Agent Response */}
      {agentResponse && (
        <Box sx={{ mb: 2 }}>
          <Typography
            variant="caption"
            sx={{
              color: '#6b7280',
              fontWeight: 500,
              mb: 1,
              display: 'block',
            }}
          >
            Agent Response
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: '#374151',
              backgroundColor: '#f8fafc',
              p: 2,
              borderRadius: 2,
              border: `1px solid ${agentConfig.brandColors.primary}20`,
              lineHeight: 1.4,
              maxHeight: 100,
              overflow: 'auto',
            }}
          >
            {agentResponse}
          </Typography>
        </Box>
      )}

      {/* Connection Status Debug */}
      <Box sx={{ mt: 1, display: 'flex', justifyContent: 'center' }}>
        <Chip
          label={`Connection: ${isConnected ? 'Connected' : 'Disconnected'}`}
          color={isConnected ? 'success' : 'error'}
          size="small"
          variant="outlined"
        />
      </Box>

      {/* Test Voice Button */}
      {onTestVoice && (
        <Box sx={{ mt: 2, display: 'flex', justifyContent: 'center' }}>
          <Button
            onClick={onTestVoice}
            disabled={!isConnected}
            startIcon={<PlayArrow />}
            variant="outlined"
            size="small"
            sx={{
              borderColor: agentConfig.brandColors.primary,
              color: agentConfig.brandColors.primary,
              '&:hover': {
                borderColor: agentConfig.brandColors.primary,
                backgroundColor: agentConfig.brandColors.primary + '10',
              },
              '&:disabled': {
                borderColor: '#e5e7eb',
                color: '#9ca3af',
              },
            }}
          >
            Test Voice
          </Button>
        </Box>
      )}

      {/* Agent Description */}
      <Box sx={{ mt: 'auto', pt: 2 }}>
        <Typography
          variant="caption"
          sx={{
            color: '#9ca3af',
            textAlign: 'center',
            display: 'block',
            lineHeight: 1.4,
          }}
        >
          {agentConfig.description}
        </Typography>
      </Box>
    </Paper>
  );
}
