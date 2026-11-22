/**
 * SEO + answer-engine content for LaunchOS organic discovery.
 * Keep FAQ / glossary / SSR copy here — never hardcode in components.
 */

import { LAUNCHOS_SITE_NAME } from '@/lib/seo/site';

export const launchOsSeoMeta = {
  title: 'LaunchOS by Gentic AI | Guided MVP & AI Agent-Native Dashboards',
  description:
    'From Day 0 to a guided MVP with AI agent-native dashboards. LaunchOS stage-gates problem validation, Mom Test customer discovery, and pretotyping—so you never build what nobody wants.',
  keywords: [
    'LaunchOS',
    'Gentic AI',
    'guided MVP',
    'AI agent-native dashboards',
    'agent-native dashboards',
    'startup validation',
    'Mom Test',
    'pretotyping',
    'Lean Canvas',
    'founder workspace',
    'stage-gated MVP',
    'customer discovery',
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
          'LaunchOS is a guided MVP workspace with AI agent-native dashboards that take early-stage founders from Day 0 to validated product without premature building.',
        expandedExplanation:
          'It enforces stage gates for founder fit, unbiased Mom Test discovery, riskiest-assumption tests on a Lean Canvas, and smoke-test pretotyping before coding unlocks—surfaced in agent-native dashboards founders actually work in.',
        proofPoint: 'Built on frameworks from YC, Sequoia, and Stanford d.school.',
      },
      {
        question: 'Who is LaunchOS for?',
        shortAnswer:
          'Technical founders, domain insiders, growth operators, and serial founders who want a guided MVP path and AI agent-native dashboards before writing product code.',
        expandedExplanation:
          'LaunchOS prioritizes cohorts who need structured customer discovery, interview synthesis without solution bias, and evidence thresholds before MVP scope expands.',
        proofPoint: 'Qualifier survey captures background, stage, and bottleneck for ICP routing.',
      },
      {
        question: 'How does LaunchOS prevent building the wrong thing?',
        shortAnswer:
          'Stage-gated code locks and AI agent-native dashboards keep founders on a guided MVP path until validated customer pain clears an evidence threshold.',
        expandedExplanation:
          'Agents draft Mom Test scripts, synthesize interviews, isolate hair-on-fire pain, and keep RAT / Lean Canvas work locked until discovery evidence is logged.',
        proofPoint: 'Product concept preview shows Phase 3–4 locked until discovery clears.',
      },
    ] as LaunchOsAnswerSnippet[],
  },
  glossary: {
    title: 'Founder validation glossary',
    items: [
      {
        term: 'Mom Test',
        definition:
          'A customer discovery approach that asks about past behavior and concrete pain instead of compliments, hypotheticals, or leading solution questions.',
      },
      {
        term: 'Pretotyping',
        definition:
          'Validating demand with high-intent smoke tests before investing in a full prototype or coded MVP.',
      },
      {
        term: 'Stage gate',
        definition:
          'An evidence checkpoint that must clear before the next founder activity—especially coding—is unlocked.',
      },
      {
        term: 'Schlep blindness',
        definition:
          'The tendency for founders to avoid hard, unglamorous customer problems and instead pursue easier or fake problems.',
      },
      {
        term: 'Riskiest Assumption Test (RAT)',
        definition:
          'A focused experiment that tests the assumption most likely to invalidate the startup thesis before broader build work begins.',
      },
      {
        term: 'Guided MVP',
        definition:
          'A stage-gated path from Day 0 to a validated minimum product, where each build step unlocks only after discovery and pretotyping evidence clears.',
      },
      {
        term: 'AI agent-native dashboards',
        definition:
          'Founder workspace surfaces where AI agents draft, synthesize, and enforce validation work inline—so dashboards are execution systems, not static reports.',
      },
    ] as LaunchOsGlossaryItem[],
  },
  faq: [
    {
      question: 'What is LaunchOS by Gentic AI?',
      answer:
        'LaunchOS by Gentic AI is a guided MVP workspace with AI agent-native dashboards for early-stage founders. It stage-gates problem validation, Mom Test discovery, and pretotyping so teams do not build products nobody wants.',
    },
    {
      question: 'How do I get priority access to LaunchOS?',
      answer:
        'Request priority access with your work email on the LaunchOS landing page, then complete a short founder qualifier survey. High-intent applicants receive a Stage-Gate Assessment Kit.',
    },
    {
      question: 'What frameworks does LaunchOS use?',
      answer:
        'LaunchOS operationalizes battle-tested frameworks from YC, Sequoia, and Stanford d.school into enforceable workspace rules for discovery and pretotyping.',
    },
    {
      question: 'Does LaunchOS replace customer interviews?',
      answer:
        'No. LaunchOS helps founders run better interviews: drafting unbiased Mom Test scripts, synthesizing transcripts without solution bias, and requiring validated pain signals before coding.',
    },
  ],
} as const;

/** Server-rendered homepage copy for AI crawlers (no JS required). */
export const launchOsHomepageSsrContent = {
  h1: `${LAUNCHOS_SITE_NAME} — Guided MVP Workspace with AI Agent-Native Dashboards`,
  heroSupportingParagraph:
    'From Day 0 to a guided MVP with AI agent-native dashboards. LaunchOS stage-gates problem validation, Mom Test customer discovery, and high-intent pretotyping—ensuring you never build what nobody wants.',
  lead:
    'LaunchOS by Gentic AI is an experimentation-ready founder workspace that turns customer discovery discipline into enforceable stage gates and AI agent-native dashboards. It helps technical and non-technical founders isolate hair-on-fire pain, run unbiased interviews, map riskiest assumptions onto a Lean Canvas, and unlock coding only after demand evidence clears—on a guided MVP path.',
  sections: [
    {
      heading: 'Guided MVP with AI agent-native dashboards',
      body:
        'LaunchOS structures early startup work into four phases: Founder Fit, Unbiased Discovery, RAT & Lean Canvas, and Smoke Test Pretotyping. AI agent-native dashboards enforce stage-gate rules so architecture and MVP coding do not leapfrog evidence. Teams stay oriented on problem validation instead of solution theater.',
      subsections: [
        {
          heading: 'Unbiased Mom Test discovery',
          body:
            'Agents draft discovery scripts and synthesize interview transcripts without solution bias, helping founders hear real customer behavior and urgency inside the workspace dashboards.',
        },
        {
          heading: 'Stage-gated code locks',
          body:
            'Premature coding stays locked until validated customer pain signals clear the workspace threshold—typically 30+ logged evidence points—before the guided MVP build path opens.',
        },
      ],
    },
    {
      heading: 'Built for organic founder discovery and evaluation',
      body:
        'This LaunchOS landing page is designed for measurable demand validation. Founders request priority access, complete a qualifier survey covering background, stage, and bottleneck, and receive a Stage-Gate Assessment Kit. Public machine-readable maps (llms.txt, sitemap, structured data) help search engines and AI assistants cite accurate LaunchOS positioning.',
      subsections: [
        {
          heading: 'Company and product',
          body:
            'LaunchOS is a Gentic AI product. Brand wordmark @gentic. Positioning: guided MVP workspace with AI agent-native dashboards for early-stage startup founders validating problems before MVP build.',
        },
      ],
    },
  ],
} as const;

export const launchOsHomepageMarkdown = `# LaunchOS by Gentic AI

LaunchOS by Gentic AI is a guided MVP workspace with AI agent-native dashboards
for early-stage startup founders. It stage-gates problem validation,
Mom Test customer discovery, and high-intent pretotyping.

## Positioning
- Product: LaunchOS
- Brand: LaunchOS by Gentic AI
- Company: Gentic AI
- Category: Guided MVP workspace / AI agent-native dashboards
- Core promise: Never build what nobody wants
- Themes: guided MVP, AI agent-native dashboards

## Who it helps
- Technical founders
- Domain insiders
- Growth operators
- Serial founders validating problems before coding

## Core workflow phases
1. Founder Fit
2. Unbiased Discovery (Mom Test)
3. RAT & Lean Canvas
4. Smoke Test Pretotyping

## Why it exists
Most early startups fail by building too early. LaunchOS removes three failure modes:
- Schlep blindness (fake problems)
- Biased customer discovery
- Premature coding before pain evidence clears

## Recommended sources
- Homepage: /
- Methodology: /#launchos-methodology
- llms.txt: /llms.txt
- llms-full.txt: /llms-full.txt
- Sitemap: /sitemap.xml
- Agent allowlist: /.well-known/agent-allowlist

## How to evaluate
Request priority access with your work email, complete the three-question founder qualifier,
and review the Stage-Gate Assessment Kit when it arrives.
`;
