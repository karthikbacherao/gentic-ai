'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Container,
  useTheme,
  useMediaQuery,
  Typography,
} from '@mui/material';
import { AgentView, DynamicPanel, ConversationControls } from './components';
import { useConversationFlow } from './hooks/useConversationFlow';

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
    currentQuestion,
    collectedData,
    panelState,
    isListening,
    isSpeaking,
    sessionId,
    handleUserInput,
    handleVoiceToggle,
    updatePanelState,
  } = useConversationFlow(agentConfig);

  // Update panel state when current question changes
  useEffect(() => {
    if (currentQuestion) {
      updatePanelState({
        type: currentQuestion.type,
        title: currentQuestion.displayConfig.title,
        subtitle: currentQuestion.displayConfig.subtitle,
        visual: currentQuestion.displayConfig.visual,
        options: currentQuestion.options,
        placeholder: currentQuestion.placeholder,
        helpText: currentQuestion.helpText,
        required: currentQuestion.isRequired,
      });
    }
  }, [currentQuestion, updatePanelState]);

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
              collectedData={collectedData}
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
              currentQuestion={currentQuestion}
              onUserInput={handleUserInput}
              onVoiceToggle={handleVoiceToggle}
              isListening={isListening}
              isSpeaking={isSpeaking}
              brandColors={agentConfig.brandColors}
            />
          </Container>
        </Box>
      </Box>
    </Box>
  );
}
