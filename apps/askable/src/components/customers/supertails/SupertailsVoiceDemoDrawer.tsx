'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildSupertailsAgentContext, supertailsDemoData } from './demoData';

interface SupertailsVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function SupertailsVoiceDemoDrawer({ open, onClose, fullScreen = false }: SupertailsVoiceDemoDrawerProps) {
  const { agent_persona } = supertailsDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Supertails Voice Demo"
      agentProps={{
        buildContext: buildSupertailsAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect products for their pet.`,
      }}
    />
  );
}

