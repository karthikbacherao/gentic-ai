'use client';

import React from 'react';
import VoiceDemoDrawer from '../VoiceDemoDrawer';
import { buildDemoAgentContext } from './buildDemoAgentContext';
import { AgentConfig } from '@/app/demo/[slug]/getAgentConfig';

interface DemoVoiceDemoDrawerProps {
  open: boolean;
  onClose: () => void;
  fullScreen?: boolean;
  agentConfig: AgentConfig;
}

export default function DemoVoiceDemoDrawer({ open, onClose, fullScreen = false, agentConfig }: DemoVoiceDemoDrawerProps) {
  const { agent_persona } = agentConfig;
  
  // Extract default language from agent config (BCP-47 format)
  // Priority: voice_parameters.language_code > locale > 'en-IN' (default to Indian English)
  const defaultLanguage = agent_persona?.voice_parameters?.language_code || agent_persona?.locale || 'en-IN';
  
  return (
    <VoiceDemoDrawer
      open={open}
      onClose={onClose}
      fullScreen={fullScreen}
      title={`${agentConfig.business_info?.business_name || agentConfig.slug} Voice Demo`}
      agentProps={{
        buildContext: (languageShort?: string) => buildDemoAgentContext(agentConfig, languageShort),
        initialPrompt: `You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them.`,
        defaultLanguage,
      }}
    />
  );
}

