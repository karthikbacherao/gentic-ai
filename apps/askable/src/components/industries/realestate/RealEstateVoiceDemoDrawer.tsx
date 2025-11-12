'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildRealEstateAgentContext, realEstateDemoData } from './demoData';

interface RealEstateVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function RealEstateVoiceDemoDrawer({ open, onClose, fullScreen = false }: RealEstateVoiceDemoDrawerProps) {
  const { agent_persona } = realEstateDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Urban Living Realty Voice Demo"
      agentProps={{
        buildContext: buildRealEstateAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find their perfect home or answer questions about properties.`,
      }}
    />
  );
}

