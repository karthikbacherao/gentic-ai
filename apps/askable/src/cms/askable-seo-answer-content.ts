export type AnswerSnippetItem = {
  question: string;
  shortAnswer: string;
  expandedExplanation: string;
  proofPoint?: string;
};

export type GlossaryItem = {
  term: string;
  definition: string;
};

export const askableSeoAnswerContent = {
  homepage: {
    title: 'Answer-first overview',
    items: [
      {
        question: 'What is Askable by Gentic AI?',
        shortAnswer: 'Askable by Gentic AI is a voice AI platform for website and telephony conversations.',
        expandedExplanation:
          'Teams use Askable to automate customer support, qualify leads, and run multilingual workflows with governed escalation and CRM-aligned outcomes.',
        proofPoint: 'Supports industry workflows across BFSI, Real Estate, E-commerce, and Travel.',
      },
    ] as AnswerSnippetItem[],
  },
  pricing: {
    title: 'Pricing quick answers',
    items: [
      {
        question: 'How is Askable priced?',
        shortAnswer:
          'Askable is usage-based from 1¢ per minute: Starter and Build are 2¢/min, Scale is 1¢/min, plus transparent base plans.',
        expandedExplanation:
          'Pricing is designed for progressive adoption, with ROI framing through modeled savings, monthly bill estimation, and plan-level feature visibility. Starter and Build bill 2¢ per voice minute; Scale bills 1¢ per minute.',
        proofPoint: 'Pricing page includes ROI calculator, bill estimator, and feature transparency matrix.',
      },
    ] as AnswerSnippetItem[],
  },
  industries: {
    title: 'Industry quick answers',
    items: [
      {
        question: 'How does Askable adapt to regulated and high-intent industries?',
        shortAnswer: 'Askable uses industry-aware workflows with guardrails, escalation logic, and multilingual support.',
        expandedExplanation:
          'For BFSI, Real Estate, E-commerce, and Travel, Askable maps voice flows to real operational constraints like compliance-safe handling, lead qualification, and booking conversion.',
        proofPoint: 'Each industry page includes dedicated deployment, challenges, ROI, and leadership sections.',
      },
    ] as AnswerSnippetItem[],
  },
  glossary: {
    title: 'Voice AI glossary',
    items: [
      {
        term: 'Voice AI latency',
        definition:
          'The response delay between user speech and agent reply. Lower latency improves conversational flow and user trust.',
      },
      {
        term: 'Warm transfer',
        definition:
          'A handoff from AI to human agent where context and transcript are passed before transfer, reducing repetition and call friction.',
      },
      {
        term: 'Data residency',
        definition:
          'How and where customer data is stored and processed to satisfy regional, legal, and enterprise governance requirements.',
      },
      {
        term: 'Lead qualification',
        definition:
          'A structured process that identifies high-intent prospects using fit, urgency, and readiness signals before routing to sales.',
      },
    ] as GlossaryItem[],
  },
} as const;

