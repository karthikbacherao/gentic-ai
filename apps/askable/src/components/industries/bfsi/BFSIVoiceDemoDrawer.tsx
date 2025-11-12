'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildBFSIAgentContext, bfsiDemoData } from './demoData';

interface BFSIVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function BFSIVoiceDemoDrawer({ open, onClose, fullScreen = false }: BFSIVoiceDemoDrawerProps) {
  const { agent_persona } = bfsiDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Nexus Financial Solutions Voice Demo"
      agentProps={{
        buildContext: buildBFSIAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their banking, insurance, or wealth management needs.`,
      }}
    />
  );
}

