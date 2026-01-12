"use client";
import React from 'react';
import { AskableVoiceDemoAgent } from '../../DemoAgent';
import { buildMuthootFinCorpOneAgentContext, muthootFinCorpOneDemoData } from './demoData';

export default function MuthootFinCorpOneVoiceDemoAgent({ hideTitle = false }: { hideTitle?: boolean }) {
  const { agent_persona } = muthootFinCorpOneDemoData;
  
  // Extract default language from demoData (BCP-47 format, default to 'en-IN')
  const defaultLanguage = agent_persona?.voice_parameters?.language_code || agent_persona?.locale || 'en-IN';
  
  return (
    <AskableVoiceDemoAgent
      hideTitle={hideTitle}
      buildContext={buildMuthootFinCorpOneAgentContext}
      agentTitle="Muthoot FinCorp ONE Voice Demo"
      initialPrompt={`You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them with their financial needs.`}
      defaultLanguage={defaultLanguage}
    />
  );
}

