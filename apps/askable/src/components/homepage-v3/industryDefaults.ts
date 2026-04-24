import type { IndustryTabContent } from './types';

export const defaultIndustryTabs: IndustryTabContent[] = [
  {
    id: 'bfsi',
    label: 'BFSI',
    headline: 'Compliance at conversation speed.',
    narrative:
      'Stop losing customers to hold music for simple balance checks. Askable detects high-risk intent and escalates to humans instantly while keeping routine flows automated.',
    featureHighlight: 'Compliance-aware NLU with instant human escalation on sensitive intents.',
    statLabel: 'Target handle-time reduction',
    statValue: '35–50%',
  },
  {
    id: 'ecommerce',
    label: 'E-commerce',
    headline: 'Recover margins, not just carts.',
    narrative:
      'Turn sizing and spec questions into confident purchases. Your agent compares products (for example, chipsets or fabrics) like a senior associate — without staffing overnight shifts.',
    featureHighlight: '24/7 technical expert mode for spec-heavy SKUs and bundles.',
    statLabel: 'Engagement lift (benchmark bands)',
    statValue: '25–40%',
  },
  {
    id: 'travel',
    label: 'Travel',
    headline: 'Chaos management, automated.',
    narrative:
      'When flights change, travelers want a rebooking path, not an apology script. Tie voice flows to itinerary systems so answers stay current as schedules move.',
    featureHighlight: 'GDS-style integrations for real-time itinerary updates (Amadeus/Sabre patterns).',
    statLabel: 'Self-serve resolution',
    statValue: '40–60%',
  },
  {
    id: 'realestate',
    label: 'Real Estate',
    headline: 'The partner who never misses a call.',
    narrative:
      'Every missed 7 AM inquiry is a missed commission. Qualify budget, timeline, and financing comfort, then push a calendar hold before the shopper moves on.',
    featureHighlight: 'Lead-to-calendar: Google/Outlook booking after qualification.',
    statLabel: 'Speed-to-lead',
    statValue: '< 60s',
  },
];
