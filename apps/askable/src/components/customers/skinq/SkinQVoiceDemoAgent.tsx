"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildSkinQAgentContext, skinqDemoData } from './demoData';

export default function SkinQVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = skinqDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildSkinQAgentContext}
      agentTitle="SkinQ Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect dermatologist-formulated skincare products for their skin concerns.`}
    />
  );
}

