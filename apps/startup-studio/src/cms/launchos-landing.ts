/**
 * ICP-specific LaunchOS landing copy (plain-English conversion funnel).
 * Technical jargon lives only in shared SEO/AEO FAQ + glossary (launchos-seo.ts).
 */

export const LANDING_ICP_VALUES = ['tech_founder', 'program_head'] as const;
export type LandingIcp = (typeof LANDING_ICP_VALUES)[number];

export const launchOsProductVideo = {
  id: 'launchos-product-video',
  eyebrow: 'Product Walkthrough',
  title: 'See LaunchOS in Action',
  subtitle: 'Watch how technical founders go from Day 0 to a validated MVP in 30 days.',
  youtubeVideoId: 'mdO0NmTpTLo',
  iframeTitle: 'LaunchOS product walkthrough video',
} as const;

export type LandingSurveyQuestion = {
  id: string;
  formKey: 'founderPersona' | 'stage' | 'mainBottleneck';
  label: string;
  options: readonly string[];
  optional?: boolean;
  freeText?: boolean;
  freeTextPlaceholder?: string;
};

export type LandingCopy = {
  icp: LandingIcp;
  brandBadge: string;
  nav: {
    secondaryLabel: string;
    secondaryHref: string;
    faqLabel: string;
    faqHref: string;
    ctaLabel: string;
  };
  hero: {
    announcementPill: string;
    headline: string;
    subtitle: string;
    emailLabel: string;
    emailPlaceholder: string;
    emailInvalidError: string;
    emailGenericError: string;
    emailNetworkError: string;
    ctaLabel: string;
    trustCopy: string;
  };
  preview: {
    eyebrow: string;
    title: string;
    subtitle: string;
    windowTitle: string;
    stages: ReadonlyArray<{
      id: string;
      title: string;
      description: string;
      status: string;
    }>;
    chatTitle: string;
    chatMessages: ReadonlyArray<{ role: 'agent' | 'user'; text: string }>;
  };
  problems: {
    eyebrow: string;
    title: string;
    subtitle: string;
    cards: ReadonlyArray<{
      id: string;
      icon: 'flame' | 'messages' | 'lock';
      title: string;
      description: string;
    }>;
  };
  methodology: {
    eyebrow: string;
    title: string;
    subtitle: string;
    pillars: ReadonlyArray<{ title: string; description: string }>;
  };
  waitlist: {
    titleStepSurvey: string;
    bodyStepSurvey: string;
    emailCapturedHint: string;
    submitLabel: string;
    incompleteError: string;
    errorFallback: string;
    confirmationTitle: string;
    confirmationBody: string;
    confirmationBadge: string;
    /** Shown after survey for tech founders (workspace access). */
    confirmationLoginLabel?: string;
    confirmationLoginHref?: string;
    /** Fixed stage value when ICP survey has fewer than 3 mapped questions. */
    defaultStage?: string;
    questions: readonly LandingSurveyQuestion[];
  };
};

export function resolveLandingIcp(raw: string | null | undefined): LandingIcp {
  const value = (raw || '').trim().toLowerCase();
  if (value === 'program_head' || value === 'program' || value === 'accelerator') {
    return 'program_head';
  }
  return 'tech_founder';
}

export const techFounderLandingCopy: LandingCopy = {
  icp: 'tech_founder',
  brandBadge: 'LaunchOS',
  nav: {
    secondaryLabel: 'How It Works',
    secondaryHref: '#launchos-methodology',
    faqLabel: 'Common Questions',
    faqHref: '#launchos-faq',
    ctaLabel: 'Get Early Access',
  },
  hero: {
    announcementPill: 'AI Co-Pilot for Technical Founders',
    headline: 'Guided 0 to MVP in 30 days for Technical Founders',
    subtitle:
      'Stop burning $200/month on AWS, Vercel, and API credits for a product with $0 in revenue. LaunchOS gives you a clear, step-by-step checklist to talk to real buyers, test willingness to pay, and launch a profitable MVP fast.',
    emailLabel: 'Work or personal email',
    emailPlaceholder: 'you@company.com',
    emailInvalidError: 'Enter a valid email address.',
    emailGenericError: 'Could not join waitlist. Try again.',
    emailNetworkError: 'Network error. Check your connection and try again.',
    ctaLabel: 'Get Early Access',
    trustCopy:
      'Built on proven launch playbooks from Y Combinator, Sequoia, and Techstars • Free Founder Fit Assessment',
  },
  preview: {
    eyebrow: 'Interactive workspace',
    title: 'A step-by-step launch path that keeps you focused on traction—not busywork.',
    subtitle:
      'Click any step below to see how your AI co-pilot helps you validate demand before you spend weeks coding.',
    windowTitle: 'LaunchOS — Founder Workspace',
    stages: [
      {
        id: 'step-1',
        title: 'Step 1: Check Your Edge',
        description:
          'Make sure your idea matches your technical skills and fastest path to early users.',
        status: 'Complete',
      },
      {
        id: 'step-2',
        title: 'Step 2: Talk to Real Buyers',
        description:
          'Get tailored interview questions and instant call summaries—zero awkward sales pitches.',
        status: 'In Progress',
      },
      {
        id: 'step-3',
        title: 'Step 3: Spot Your Biggest Risks',
        description:
          'Pinpoint the top 3 reasons buyers might say no before you build full features.',
        status: 'Next',
      },
      {
        id: 'step-4',
        title: 'Step 4: Run a Quick Demand Test',
        description:
          'Launch a simple test page to prove people will sign up or pay before writing backend code.',
        status: 'Next',
      },
    ],
    chatTitle: 'LaunchOS Co-Pilot',
    chatMessages: [
      {
        role: 'agent',
        text: 'You logged 12 user chats, but only 4 people said this problem costs them real time or money. Let’s get 10 more clear pain signals before you spin up production infrastructure.',
      },
      {
        role: 'user',
        text: 'Can I start setting up the database and auth flow anyway?',
      },
      {
        role: 'agent',
        text: 'Hold off for 48 hours—most builders waste $2,000+ and 6 weeks coding features buyers don’t want. Want me to draft 5 short outreach messages to get those next 10 buyer calls booked?',
      },
    ],
  },
  problems: {
    eyebrow: 'Why technical founders stall',
    title: 'Ship Faster. Waste Zero Runway.',
    subtitle:
      'LaunchOS turns cloud spend and coding energy into buyer proof before you over-build.',
    cards: [
      {
        id: 'pay-to-solve',
        icon: 'flame',
        title: 'Find Problems People Pay to Solve',
        description:
          'Stop guessing what to build. LaunchOS helps you uncover painful, everyday workflows that businesses and users already spend money trying to fix.',
      },
      {
        id: 'honest-answers',
        icon: 'messages',
        title: 'Get Honest Answers From Strangers',
        description:
          'Friends will tell you your app is “cool.” Our AI writes natural conversation scripts and summarizes calls so you hear the unfiltered truth about what buyers will pay for.',
      },
      {
        id: 'prove-demand',
        icon: 'lock',
        title: 'Prove Demand Before You Over-Build',
        description:
          'Avoid the 6-month code trap. Test pricing, signups, and customer commitment first so every line of code you write goes toward a product people actually buy.',
      },
    ],
  },
  methodology: {
    eyebrow: 'How it works',
    title: 'Built for Builders Who Want Revenue, Not Just GitHub Commits.',
    subtitle: 'Three simple rules keep you focused on traction.',
    pillars: [
      {
        title: 'Customers Before Code',
        description: 'Every sprint starts with real buyer conversations, not a blank IDE.',
      },
      {
        title: 'Real Behavior Over Compliments',
        description:
          'Track what users have actually paid for in the past—never rely on “I would totally use that.”',
      },
      {
        title: 'Test Demand in Days',
        description:
          'Validate pricing and signups with lightweight test pages before investing months in engineering.',
      },
    ],
  },
  waitlist: {
    titleStepSurvey: "You're in! Answer 3 quick questions to unlock your 30-Day Launch Checklist:",
    bodyStepSurvey: 'This helps us personalize your pilot path.',
    emailCapturedHint: 'Email locked in — finish the quick questions below.',
    submitLabel: 'Unlock My Launch Checklist',
    incompleteError: 'Please answer the required questions.',
    errorFallback: 'Something went wrong. Please try again.',
    confirmationTitle: "You're on the priority list.",
    confirmationBody: 'Check your inbox for your 30-Day Launch Checklist and pilot access next steps.',
    confirmationBadge: 'Early access confirmed',
    confirmationLoginLabel: 'Log in to LaunchOS',
    confirmationLoginHref: '/login',
    defaultStage: 'Independent / exploring',
    questions: [
      {
        id: 'building',
        formKey: 'founderPersona',
        label: 'What are you building right now?',
        options: [
          'B2B SaaS / DevTool',
          'Consumer / AI App',
          'Marketplace',
          'Still exploring ideas',
        ],
      },
      {
        id: 'bottleneck',
        formKey: 'mainBottleneck',
        label: 'What is your biggest bottleneck this week?',
        options: [
          'Getting buyer interviews',
          'Knowing what features to build',
          'Getting first paying users',
          'Spending too much time coding',
        ],
      },
      {
        id: 'incubator',
        formKey: 'stage',
        label: 'Are you currently in an incubator or accelerator? (Optional)',
        options: [],
        optional: true,
        freeText: true,
        freeTextPlaceholder: 'Enter program name to unlock a free team workspace',
      },
    ],
  },
};

export const programHeadLandingCopy: LandingCopy = {
  icp: 'program_head',
  brandBadge: 'LaunchOS for Programs',
  nav: {
    secondaryLabel: 'Cohort Visibility',
    secondaryHref: '#launchos-preview',
    faqLabel: 'Common Questions',
    faqHref: '#launchos-faq',
    ctaLabel: 'Get Cohort Audit Kit',
  },
  hero: {
    announcementPill: 'For Incubators, Accelerators & University Venture Programs',
    headline: 'Stop Demo Day Surprises—Know Which Cohort Teams Have Real Customer Proof.',
    subtitle:
      'Replace messy, self-reported discovery spreadsheets with verifiable customer interview logs. LaunchOS guides your founders step-by-step from customer discovery to tested demand—with zero heavy software setup for your staff.',
    emailLabel: 'Institutional or program email',
    emailPlaceholder: 'director@accelerator.edu',
    emailInvalidError: 'Enter a valid email address.',
    emailGenericError: 'Could not submit. Try again.',
    emailNetworkError: 'Network error. Check your connection and try again.',
    ctaLabel: 'Get Free Cohort Audit Kit & 5-Team Pilot',
    trustCopy:
      'Works alongside your existing curriculum • No IT integration required • Free pilot for up to 5 cohort teams',
  },
  preview: {
    eyebrow: 'Cohort visibility',
    title: 'See real customer validation across every team in 60 seconds.',
    subtitle:
      'Give mentors and directors an instant view of who is talking to customers versus who is hiding behind code.',
    windowTitle: 'LaunchOS — Cohort Dashboard',
    stages: [
      {
        id: 'ms-1',
        title: 'Milestone 1: Customer Segment Locked',
        description: 'Teams define a specific buyer profile instead of pitching “everyone.”',
        status: 'Complete',
      },
      {
        id: 'ms-2',
        title: 'Milestone 2: Verified Buyer Interviews',
        description:
          'AI summarizes interview transcripts and flags leading questions or fake notes. (In Progress — 18/30 Logged)',
        status: 'In Progress',
      },
      {
        id: 'ms-3',
        title: 'Milestone 3: Core Risk Check',
        description:
          'Teams identify their #1 business risk before spending grant money on development.',
        status: 'Waiting on Evidence',
      },
      {
        id: 'ms-4',
        title: 'Milestone 4: Pre-Demo Day Demand Test',
        description: 'Teams capture real signups, waitlist conversions, or pilot commitments.',
        status: 'Locked',
      },
    ],
    chatTitle: 'Cohort Alert',
    chatMessages: [
      {
        role: 'agent',
        text: 'Team Alpha logged 14 customer interviews this week (11 verified out-of-network buyers). Team Beta has 0 logged interviews and spent 40 hours coding—flagged for mentor check-in.',
      },
      {
        role: 'user',
        text: 'Can we get a clean view before Demo Day dry runs?',
      },
      {
        role: 'agent',
        text: 'Yes—share one invite link with the cohort. Mentors will see apples-to-apples validation metrics without chasing spreadsheets.',
      },
    ],
  },
  problems: {
    eyebrow: 'Why programs adopt LaunchOS',
    title: 'Built for Lean Accelerator Teams Still Running on Spreadsheets.',
    subtitle: 'Less admin. More verifiable customer proof before Demo Day.',
    cards: [
      {
        id: 'ditch-sheets',
        icon: 'messages',
        title: 'Ditch Fragile Discovery Spreadsheets',
        description:
          'No more chasing founders for scattered Google Sheets or last-minute Demo Day slide updates. Every interview insight and customer quote stays organized in one place.',
      },
      {
        id: 'catch-overbuild',
        icon: 'lock',
        title: 'Catch Over-Building Early',
        description:
          'First-time and technical founders naturally default to coding. LaunchOS nudges teams to verify real buyer demand before burning grant capital on unvalidated builds.',
      },
      {
        id: 'zero-admin',
        icon: 'flame',
        title: 'Zero Admin Overhead for Directors',
        description:
          'No complex LMS or enterprise software migration. Share one invite link with your cohort and let the AI co-pilot coach teams between weekly mentor office hours.',
      },
    ],
  },
  methodology: {
    eyebrow: 'How it works for your next cohort',
    title: 'Launch With Your Cohort in Under 10 Minutes.',
    subtitle: 'Invite, log discovery, review clean progress.',
    pillars: [
      {
        title: 'Invite Your Teams',
        description:
          'Send a single onboarding link to 5–50 cohort founders—no IT setup required.',
      },
      {
        title: 'Founders Log Real Discovery',
        description:
          'Teams use built-in interview guides and demand tests to collect verifiable buyer evidence.',
      },
      {
        title: 'Mentors Review Clean Progress',
        description:
          'Walk into weekly check-ins and Demo Day prep with clear, apples-to-apples validation metrics across every startup.',
      },
    ],
  },
  waitlist: {
    titleStepSurvey:
      'Your Cohort Discovery Audit Kit is on the way. Tell us two quick details to activate your free 5-team pilot:',
    bodyStepSurvey: 'Two questions help us size your pilot workspace.',
    emailCapturedHint: 'Email locked in — finish the intake below.',
    submitLabel: 'Activate 5-Team Pilot',
    incompleteError: 'Please answer both questions.',
    errorFallback: 'Something went wrong. Please try again.',
    confirmationTitle: 'Your Cohort Audit Kit is queued.',
    confirmationBody:
      'Check your inbox for the Cohort Discovery Audit Kit and steps to activate your free 5-team pilot.',
    confirmationBadge: 'Program pilot confirmed',
    defaultStage: 'Program / Accelerator',
    questions: [
      {
        id: 'cohort-size',
        formKey: 'founderPersona',
        label: 'How many startups are in your upcoming cohort?',
        options: ['1–10 teams', '11–25 teams', '26–50 teams', '50+ teams'],
      },
      {
        id: 'tracking',
        formKey: 'mainBottleneck',
        label: 'How do you currently track founder customer discovery?',
        options: [
          'Google Sheets / Excel',
          'Notion / Airtable',
          'Manual mentor check-ins',
          'Other',
        ],
      },
    ],
  },
};

export const landingCopyByIcp: Record<LandingIcp, LandingCopy> = {
  tech_founder: techFounderLandingCopy,
  program_head: programHeadLandingCopy,
};

export function getLandingCopy(icp: LandingIcp = 'tech_founder'): LandingCopy {
  return landingCopyByIcp[icp];
}
