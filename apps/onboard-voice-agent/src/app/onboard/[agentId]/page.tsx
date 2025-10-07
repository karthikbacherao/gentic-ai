import React from 'react';
import { notFound } from 'next/navigation';
import { OnboardingAgentPage } from './OnboardingAgentPage';

interface PageProps {
  params: Promise<{
    agentId: string;
  }>;
}

// This is a Server Component that fetches the agent configuration
export default async function AgentPage({ params }: PageProps) {
  const { agentId } = await params;

  // TODO: Fetch agent configuration from database
  // For now, we'll use mock data
  const agentConfig = {
    id: agentId,
    name: 'Acme Welcome Guide',
    description: 'Your friendly onboarding assistant',
    type: 'onboarding',
    status: 'active',
    configuration: {
      personality: 'friendly',
      tone: 'professional',
      language: 'en',
      voiceEnabled: true,
      videoEnabled: false,
    },
    avatarUrl: null,
    videoUrl: null,
    brandColors: {
      primary: '#4f46e5',
      secondary: '#7c3aed',
      accent: '#ec4899',
    },
    introductionContent: {
      title: 'Welcome to Acme!',
      subtitle: 'Let\'s get you set up',
      content: 'I\'m here to help you get started with our platform. This will only take a few minutes.',
    },
    questions: [
      {
        id: '1',
        order: 1,
        question: 'What is your primary goal with our platform?',
        type: 'options',
        isRequired: true,
        options: [
          { label: 'Analytics & Reporting', value: 'analytics' },
          { label: 'Customer Management', value: 'customer-management' },
          { label: 'Marketing Automation', value: 'marketing' },
          { label: 'Other', value: 'other' },
        ],
        displayConfig: {
          title: 'What\'s your main goal?',
          subtitle: 'Select your primary use case',
          visual: 'goal-icon',
        },
        slotName: 'primary_goal',
        slotType: 'string',
      },
      {
        id: '2',
        order: 2,
        question: 'What is your best email address?',
        type: 'email',
        isRequired: true,
        placeholder: 'name@company.com',
        helpText: 'We\'ll use this to send you important updates',
        displayConfig: {
          title: 'Your Contact Email',
          subtitle: 'We\'ll use this for important updates',
          visual: 'email-icon',
        },
        slotName: 'email',
        slotType: 'email',
      },
      {
        id: '3',
        order: 3,
        question: 'How many team members will be using this platform?',
        type: 'options',
        isRequired: true,
        options: [
          { label: 'Just me (1)', value: '1' },
          { label: 'Small team (2-10)', value: '2-10' },
          { label: 'Medium team (11-50)', value: '11-50' },
          { label: 'Large team (50+)', value: '50+' },
        ],
        displayConfig: {
          title: 'Team Size',
          subtitle: 'How many people will use this?',
          visual: 'team-icon',
        },
        slotName: 'team_size',
        slotType: 'string',
      },
    ],
  };

  // If agent not found, return 404
  if (!agentConfig) {
    notFound();
  }

  return <OnboardingAgentPage agentConfig={agentConfig} />;
}

// Generate metadata for the page
export async function generateMetadata({ params }: PageProps) {
  const { agentId } = await params;
  
  // TODO: Fetch agent metadata from database
  return {
    title: 'Onboarding Agent',
    description: 'Complete your onboarding with our AI assistant',
  };
}
