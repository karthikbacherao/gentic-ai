'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildFabindiaAgentContext, fabindiaDemoData } from './demoData';

interface FabindiaVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function FabindiaVoiceDemoDrawer({ open, onClose, fullScreen = false }: FabindiaVoiceDemoDrawerProps) {
  const { agent_persona } = fabindiaDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Fabindia Voice Demo"
      agentProps={{
        buildContext: buildFabindiaAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect fashion, home, or lifestyle products.`,
      }}
    />
  );
}

