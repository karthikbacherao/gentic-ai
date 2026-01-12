"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildSkinQAgentContext, skinqDemoData } from './demoData';

export default function SkinQVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = skinqDemoData;
  
  // Extract default language from demoData (BCP-47 format, default to 'en-IN')
  const defaultLanguage = agent_persona?.voice_parameters?.language_code || agent_persona?.locale || 'en-IN';
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildSkinQAgentContext}
      agentTitle="SkinQ Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect dermatologist-formulated skincare products for their skin concerns.`}
      defaultLanguage={defaultLanguage}
    />
  );
}

