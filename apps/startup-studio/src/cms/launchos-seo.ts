/**
 * SEO + answer-engine content for LaunchOS organic discovery.
 * Keep FAQ / glossary / SSR copy here — never hardcode in components.
 * Visible above-the-fold marketing copy stays plain English in launchos-landing.ts.
 */

import { LAUNCHOS_SITE_NAME } from '@/lib/seo/site';

export const launchOsSeoMeta = {
  title: 'LaunchOS by Gentic AI | Guided MVP & AI Agent-Native Dashboards',
  description:
    'Go from idea to paying customers in 30 days with an AI startup co-pilot and AI agent-native dashboards. LaunchOS helps founders and accelerator cohorts validate demand before writing production code.',
  keywords: [
    'LaunchOS',
    'Gentic AI',
    'guided MVP',
    'AI agent-native dashboards',
    'AI startup co-pilot',
    'agent-native dashboards',
    'startup validation',
    'Mom Test',
    'pretotyping',
    'smoke testing',
    'Lean Canvas',
    'Riskiest Assumption Test',
    'founder workspace',
    'stage-gated MVP',
    'customer discovery',
    'accelerator cohort tracking',
    'agent-native startup tools',
  ],
  pathName: '/',
} as const;

export type LaunchOsAnswerSnippet = {
  question: string;
  shortAnswer: string;
  expandedExplanation: string;
  proofPoint?: string;
};

export type LaunchOsGlossaryItem = {
  term: string;
  definition: string;
};

export const launchOsSeoAnswerContent = {
  homepage: {
    title: 'Answer-first overview',
    items: [
      {
        question: 'What is LaunchOS by Gentic AI?',
        shortAnswer:
          'LaunchOS is a guided 0-to-MVP founder workspace with AI agent-native dashboards that helps early-stage founders and accelerator cohorts validate customer demand before writing production code.',
        expandedExplanation:
          'It operationalizes proven startup frameworks from Y Combinator, Sequoia, and Stanford d.school into step-by-step discovery, risk testing, and demand validation workflows.',
        proofPoint: 'Built on frameworks from YC, Sequoia, and Stanford d.school.',
      },
      {
        question: 'How does LaunchOS help founders avoid building the wrong product?',
        shortAnswer:
          'LaunchOS replaces guesswork with structured customer discovery and quantitative smoke tests.',
        expandedExplanation:
          'Its AI co-pilot drafts unbiased Mom Test interview scripts, synthesizes call transcripts without solution bias, maps Riskiest Assumption Tests (RAT), and enforces stage-gated validation milestones before engineering begins.',
        proofPoint: 'Demand proof unlocks build work—not optimism.',
      },
      {
        question: 'Who is LaunchOS built for?',
        shortAnswer:
          'Early-stage technical builders and solo founders, plus university incubators, accelerators, and micro-grant programs.',
        expandedExplanation:
          'Founders use LaunchOS to go from Day 0 to a validated MVP in 30 days without wasting cloud or engineering spend. Programs use it for structured cohort validation tracking without heavy software setup.',
        proofPoint: 'Two ICP paths: technical founders and program heads.',
      },
    ] as LaunchOsAnswerSnippet[],
  },
  glossary: {
    title: 'Startup Validation Glossary',
    items: [
      {
        term: 'Customer Discovery (Mom Test)',
        definition:
          'Interviewing potential buyers about their past behavior, real costs, and daily workflow headaches—rather than pitching your idea or asking for hypothetical opinions.',
      },
      {
        term: 'Pretotyping (Smoke Testing)',
        definition:
          'Testing real market demand using a lightweight landing page, waitlist, or pilot offer before investing weeks or thousands of dollars into building full software.',
      },
      {
        term: 'Stage-Gated Validation',
        definition:
          'Using clear evidence milestones—such as verified buyer interviews or signup conversion rates—to decide when a startup is ready to move from research to MVP development.',
      },
      {
        term: 'Riskiest Assumption Test (RAT)',
        definition:
          'Identifying and testing the single biggest unknown that could cause a startup idea to fail before building out secondary features.',
      },
      {
        term: 'Guided MVP & AI Agent-Native Workspace',
        definition:
          'An interactive founder dashboard where AI assistants actively draft interview scripts, synthesize discovery evidence, and track validation milestones alongside the founding team.',
      },
      {
        term: 'Schlep blindness',
        definition:
          'The tendency for founders to avoid hard, unglamorous customer problems and instead pursue easier or fake problems.',
      },
    ] as LaunchOsGlossaryItem[],
  },
  faq: [
    {
      question: 'What is LaunchOS by Gentic AI?',
      answer:
        'LaunchOS is a guided 0-to-MVP founder workspace with AI agent-native dashboards that helps early-stage founders and accelerator cohorts validate customer demand before writing production code. It operationalizes proven startup frameworks from Y Combinator, Sequoia, and Stanford d.school into step-by-step discovery, risk testing, and demand validation workflows.',
    },
    {
      question: 'How does LaunchOS help founders avoid building the wrong product?',
      answer:
        'LaunchOS replaces guesswork with structured customer discovery and quantitative smoke tests. Its AI co-pilot drafts unbiased Mom Test interview scripts, synthesizes call transcripts without solution bias, maps Riskiest Assumption Tests (RAT), and enforces stage-gated validation milestones before engineering begins.',
    },
    {
      question: 'Who is LaunchOS built for?',
      answer:
        'LaunchOS serves two primary groups: (1) early-stage technical builders and solo founders looking to go from Day 0 to a validated MVP in 30 days without wasting cloud or engineering spend, and (2) university incubators, startup accelerators, and micro-grant programs that need structured cohort validation tracking.',
    },
    {
      question: 'Does LaunchOS replace talking to customers?',
      answer:
        'No. LaunchOS helps founders run better, faster customer conversations—preparing unbiased interview questions, organizing notes, and guiding lightweight landing page pretotypes so founders have real buyer evidence before building.',
    },
  ],
} as const;

/** Server-rendered homepage copy for AI crawlers (no JS required). */
export const launchOsHomepageSsrContent = {
  h1: `${LAUNCHOS_SITE_NAME} — Guided MVP Workspace with AI Agent-Native Dashboards`,
  heroSupportingParagraph:
    'From Day 0 to a guided MVP with AI agent-native dashboards. Go from idea to paying customers in 30 days with an AI startup co-pilot that proves demand before you write production code.',
  lead:
    'LaunchOS by Gentic AI is a guided 0-to-MVP founder workspace with AI agent-native dashboards. Visible marketing stays plain English; technical frameworks (Mom Test, pretotyping, stage-gated validation, RAT) are indexed for search and answer engines via FAQ, glossary, and structured data.',
  sections: [
    {
      heading: 'Guided MVP with AI agent-native dashboards',
      body:
        'LaunchOS structures early startup work into a step-by-step launch checklist: founder edge, real buyer interviews, biggest-risk tests, and quick demand tests before backend engineering. AI co-pilot surfaces keep founders and cohorts focused on traction evidence.',
      subsections: [
        {
          heading: 'Unbiased Mom Test discovery',
          body:
            'Agents draft discovery scripts and synthesize interview transcripts without solution bias, helping founders hear real customer behavior and willingness to pay.',
        },
        {
          heading: 'Stage-gated code locks',
          body:
            'Premature coding stays locked until validated customer pain and demand signals clear evidence thresholds on the guided MVP path.',
        },
      ],
    },
    {
      heading: 'Built for founders and lean accelerator programs',
      body:
        'Technical founders use LaunchOS to avoid wasted AWS/Vercel/API spend. Program heads use it to replace fragile discovery spreadsheets with verifiable cohort interview logs before Demo Day.',
      subsections: [
        {
          heading: 'Company and product',
          body:
            'LaunchOS is a Gentic AI product. Brand wordmark @gentic. Positioning: AI startup co-pilot / guided MVP workspace with AI agent-native dashboards.',
        },
      ],
    },
  ],
} as const;

export const launchOsHomepageMarkdown = `# LaunchOS by Gentic AI

LaunchOS by Gentic AI is a guided 0-to-MVP founder workspace with AI agent-native dashboards
for early-stage startup founders and accelerator cohorts. Visible marketing emphasizes an
AI startup co-pilot and a step-by-step launch checklist; technical frameworks are indexed
for SEO/AEO via FAQ and glossary.

## Positioning
- Product: LaunchOS
- Brand: LaunchOS by Gentic AI
- Company: Gentic AI
- Category: Guided MVP workspace / AI agent-native dashboards / AI startup co-pilot
- Core promise: Never build what nobody wants
- Themes: guided MVP, AI agent-native dashboards, AI startup co-pilot

## Who it helps
- Technical founders launching in ~30 days
- Solo builders avoiding wasted cloud/API spend
- University incubators, accelerators, and micro-grant programs

## Core workflow phases
1. Check your edge / founder fit
2. Talk to real buyers (Mom Test customer discovery)
3. Spot biggest risks (RAT & Lean Canvas)
4. Run a quick demand test (pretotyping / smoke testing)

## Why it exists
Most early startups fail by building too early. LaunchOS removes three failure modes:
- Schlep blindness (fake problems)
- Biased customer discovery
- Premature coding before pain evidence clears

## Recommended sources
- Homepage: /
- How it works: /#launchos-methodology
- Common questions: /#launchos-faq
- llms.txt: /llms.txt
- llms-full.txt: /llms-full.txt
- Sitemap: /sitemap.xml
- Agent allowlist: /.well-known/agent-allowlist

## How to evaluate
Request early access with your email, complete the short ICP qualifier,
and review the launch checklist or cohort audit kit when it arrives.
`;
