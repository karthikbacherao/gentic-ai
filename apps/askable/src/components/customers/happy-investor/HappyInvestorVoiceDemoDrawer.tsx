'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildHappyInvestorAgentContext, happyInvestorDemoData } from './demoData';

interface HappyInvestorVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function HappyInvestorVoiceDemoDrawer({ open, onClose, fullScreen = false }: HappyInvestorVoiceDemoDrawerProps) {
  const { agent_persona } = happyInvestorDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Happy Investor Voice Demo"
      agentProps={{
        buildContext: buildHappyInvestorAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their financial planning and investment inquiries.`,
      }}
    />
  );
}

