"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildBuyWowAgentContext, buywowDemoData } from './demoData';

export default function BuyWowVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = buywowDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildBuyWowAgentContext}
      agentTitle="BuyWOW Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them find the perfect beauty, skincare, haircare, or wellness products.`}
    />
  );
}

