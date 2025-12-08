'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildWonderchefAgentContext, wonderchefDemoData } from './demoData';

interface WonderchefVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function WonderchefVoiceDemoDrawer({ open, onClose, fullScreen = false }: WonderchefVoiceDemoDrawerProps) {
  const { agent_persona } = wonderchefDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Wonderchef Voice Demo"
      agentProps={{
        buildContext: buildWonderchefAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect kitchen products for their cooking needs.`,
      }}
    />
  );
}

