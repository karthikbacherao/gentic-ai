'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Container,
  useTheme,
  useMediaQuery,
  Typography,
} from '@mui/material';
import { AgentView, DynamicPanel, ConversationControls } from './components';
import { useOnboarding } from './hooks/useOnboarding';

interface AgentConfig {
  id: string;
  name: string;
  description: string;
  type: string;
  status: string;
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
  introductionContent: {
    title: string;
    subtitle: string;
    content: string;
  };
  questions: Array<{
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
  }>;
}

interface OnboardingAgentPageProps {
  agentConfig: AgentConfig;
}

export function OnboardingAgentPage({ agentConfig }: OnboardingAgentPageProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const {
    currentStep,
    totalSteps,
    current: currentQuestion,
    collected: collectedData,
    panel: panelState,
    agentResponse,
    handleUserInput,
    toggleVoice: handleVoiceToggle,
    isRecording,
    voiceError,
    liveStatus,
    liveError,
    reconnectLive,
    disconnectLive,
  } = useOnboarding({
    agentId: agentConfig.id,
    name: agentConfig.name,
    introTitle: agentConfig.introductionContent.title,
    introSubtitle: agentConfig.introductionContent.subtitle,
    introContent: agentConfig.introductionContent.content,
    steps: agentConfig.questions.map((q) => ({
      id: q.id,
      question: q.question,
      slotName: q.slotName,
      slotType: q.slotType,
      type: q.type === 'options' ? 'options' : 'text_input',
      options: q.options?.map((o) => o.label || o.value),
      placeholder: q.placeholder,
    })),
  });
  const isListening = isRecording;
  const isSpeaking = false;
  const isConnected = liveStatus === 'open';

  const uiCurrentQuestion = useMemo(() => {
    return agentConfig.questions[currentStep] ?? null;
  }, [agentConfig, currentStep]);

  // Test voice function
  const handleTestVoice = useCallback(() => {
    console.log('[OnboardingAgentPage] Testing voice functionality');
    const testMessage = "Hello! This is a test of the voice functionality. Can you hear me clearly?";
    handleUserInput(testMessage);
  }, [handleUserInput]);

  // Update panel state when current question changes
  useEffect(() => {
    // Panel is driven via tool calls; no local update here
  }, [currentQuestion]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100vw',
        margin: 0,
        padding: 0,
        backgroundColor: '#f8fafc',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Header */}
      <Box
        sx={{
          backgroundColor: 'white',
          borderBottom: '1px solid #e2e8f0',
          py: 2,
          px: 3,
        }}
      >
        <Container maxWidth="xl">
          <Typography
            variant="h6"
            sx={{
              color: agentConfig.brandColors.primary,
              fontWeight: 600,
            }}
          >
            {agentConfig.name}
          </Typography>
          {!isConnected && (
            <Box sx={{ mt: 1 }}>
              <Typography variant="caption" sx={{ color: liveError ? '#ef4444' : '#9ca3af' }}>
                {liveError ? `Voice connect error: ${liveError}` : 'Connecting to voice service...'}
              </Typography>
            </Box>
          )}
        </Container>
      </Box>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <Container
          maxWidth="xl"
          sx={{
            flex: 1,
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            py: 3,
            px: 3,
            gap: 3,
          }}
        >
          {/* Agent View - Left Pane (30-40% on desktop, 40% height on mobile) */}
          <Box
            sx={{
              width: isMobile ? '100%' : '35%',
              height: isMobile ? '40vh' : 'auto',
              minHeight: isMobile ? '300px' : '500px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <AgentView
              agentConfig={agentConfig}
              currentStep={currentStep}
              totalSteps={totalSteps}
              isListening={isListening}
              isSpeaking={isSpeaking}
              isConnected={isConnected}
              collectedData={collectedData}
              agentResponse={agentResponse}
              voiceError={voiceError}
              onTestVoice={handleTestVoice}
            />
          </Box>

          {/* Dynamic Display Panel - Right Pane (60-70% on desktop, 60% height on mobile) */}
          <Box
            sx={{
              width: isMobile ? '100%' : '65%',
              height: isMobile ? '60vh' : 'auto',
              minHeight: isMobile ? '400px' : '500px',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <DynamicPanel
              panelState={panelState}
              brandColors={agentConfig.brandColors}
              onOptionSelect={(value) => handleUserInput(value)}
            />
          </Box>
        </Container>

        {/* Conversation Controls - Fixed at bottom */}
        <Box
          sx={{
            position: isMobile ? 'fixed' : 'relative',
            bottom: isMobile ? 0 : 'auto',
            left: 0,
            right: 0,
            backgroundColor: 'white',
            borderTop: '1px solid #e2e8f0',
            p: 2,
            zIndex: 1000,
          }}
        >
          <Container maxWidth="xl">
              <ConversationControls
              currentQuestion={uiCurrentQuestion}
              onUserInput={handleUserInput}
              onVoiceToggle={handleVoiceToggle}
              isListening={isListening}
              isSpeaking={isSpeaking}
              isConnected={isConnected}
              brandColors={agentConfig.brandColors}
              voiceError={voiceError}
            />
          </Container>
        </Box>
      </Box>
    </Box>
  );
}
