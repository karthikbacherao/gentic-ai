'use client';

import React from 'react';
import VoiceDemoDrawer from '../../VoiceDemoDrawer';
import { buildAnandamWorldCityAgentContext, anandamWorldCityDemoData } from './demoData';

interface AnandamWorldCityVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
}

export default function AnandamWorldCityVoiceDemoDrawer({ open, onClose, fullScreen = false }: AnandamWorldCityVoiceDemoDrawerProps) {
  const { agent_persona } = anandamWorldCityDemoData;
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title="Anandam World City Voice Demo"
      agentProps={{
        buildContext: buildAnandamWorldCityAgentContext,
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect property at Anandam World City.`,
      }}
    />
  );
}

