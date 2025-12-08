'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildFridoAgentContext, fridoDemoData } from './demoData';

interface FridoVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function FridoVoiceDemoDrawer({ open, onClose, fullScreen = false }: FridoVoiceDemoDrawerProps) {
  const { agent_persona } = fridoDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Frido Voice Demo"
      agentProps={{
        buildContext: buildFridoAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect products for their needs.`,
      }}
    />
  );
}

