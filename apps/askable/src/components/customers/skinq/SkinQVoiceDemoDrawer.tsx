'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildSkinQAgentContext, skinqDemoData } from './demoData';

interface SkinQVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function SkinQVoiceDemoDrawer({ open, onClose, fullScreen = false }: SkinQVoiceDemoDrawerProps) {
  const { agent_persona } = skinqDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="SkinQ Voice Demo"
      agentProps={{
        buildContext: buildSkinQAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect dermatologist-formulated skincare products for their skin concerns.`,
      }}
    />
  );
}

