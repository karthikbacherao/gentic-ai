"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildHappyInvestorAgentContext, happyInvestorDemoData } from './demoData';

export default function HappyInvestorVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = happyInvestorDemoData;
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildHappyInvestorAgentContext}
      agentTitle="Happy Investor Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their financial planning and investment inquiries.`}
    />
  );
}

