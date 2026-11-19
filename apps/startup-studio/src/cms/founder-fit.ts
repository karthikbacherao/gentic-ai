/**
 * Founder Fit Assessment CMS: section copy, explainers, ids, Step 1–4 form options.
 */

export const founderFitSectionIds = ['profile', 'mindset', 'capability', 'fmf'] as const;
export type FounderFitSectionId = (typeof founderFitSectionIds)[number];

export const founderFitIds = {
  page: 'launchos-ff-page',
  section: (id: string) => ({
    root: `launchos-ff-${id}`,
    explainer: `launchos-ff-${id}-explainer`,
    next: `launchos-ff-${id}-next`,
    form: `launchos-ff-${id}-form`,
    diagnosis: `launchos-ff-${id}-diagnosis`,
    error: `launchos-ff-${id}-error`,
    back: `launchos-ff-${id}-back`,
    continue: `launchos-ff-${id}-continue`,
    visual: `launchos-ff-${id}-visual`,
    field: (fieldId: string) => `launchos-ff-${id}-${fieldId}`,
    fieldLabel: (fieldId: string) => `launchos-ff-${id}-${fieldId}-label`,
  }),
} as const;

export const founderFitStepper = {
  title: 'Founder Fit Assessment',
  description:
    'Phase 1, Stage 1–4: establish founder baseline, mindset, capability, and founder–market fit before Ideation.',
  sections: [
    { id: 'profile', label: 'Profile & Ambition' },
    { id: 'mindset', label: 'Mindset & Archetype' },
    { id: 'capability', label: 'Capability & Passion' },
    { id: 'fmf', label: 'FMF Synthesis' },
  ],
} as const;

/** Stage 1 Agent Workspace welcome — shown before the questionnaire. */
export const profileWelcomeCopy = {
  eyebrow: 'Phase 1, Stage 1 · Profile & Ambition Engine',
  title: 'Welcome to your Agent-Native Founder Workspace',
  paragraphs: [
    'Building a venture-backed startup or high-margin cash-flow asset is an exercise in systematic risk reduction: 42% of startups fail by building solutions for non-existent market problems, while another 23% fail due to team and execution mismatches.',
    'This workspace acts as your automated co-founder and venture partner. Across our 5-phase framework, we will advance from Founder Fit & Ideation to Problem Validation, Pretotyping, and MVP Launch. Stage gates lock execution until market demand and founder leverage are quantitatively verified.',
    'To establish your baseline profile, upload your Resume/CV or a detailed bio document below. The workspace engine will parse your background to extract domain tenure, technical stack depth, and historical execution signals.',
  ],
  beginLabel: 'Begin questionnaire',
} as const;

export const founderFitExplainers: Record<
  FounderFitSectionId,
  {
    title: string;
    whyItMatters: string;
    methodName: string;
    methodBlurb: string;
    example: string;
    pitfalls: string[];
    successMetric?: string;
    visual: {
      type: 'matrix_2x2' | 'radar_5' | 'ikigai' | 'flow_horizontal' | 'none';
      ariaLabel: string;
      caption: string;
    };
  }
> = {
  profile: {
    title: 'Profile & Ambition Engine',
    whyItMatters:
      'Stage 1 initiates the founder’s onboarding flow. It parses uploaded Resume/CV or detailed bio documents, captures un-scrapable baseline metrics, evaluates financial/governance expectations via the HBS Rich vs. King Framework, and calibrates the workspace agent’s operating mode and pushback intensity.',
    methodName: 'Document ingestion + HBS Rich vs. King + agent calibration',
    methodBlurb:
      'Upload a Resume/CV or detailed bio document. Confirm the Instant Profile Mirror, then complete baseline inputs, Rich vs. King diagnostics, and agent operating mode.',
    example:
      'A technical founder uploads a resume, confirms the Instant Profile Mirror, selects Bootstrapped Cash-Flow Asset + King orientation, and chooses Technical Architect + Research agent superpowers with High Pushback.',
    pitfalls: [
      'Skipping the resume/bio upload forces more manual entry for past execution history.',
      'Optimistic runway estimates can unlock build plans you cannot fund.',
      'Selecting Rich orientation while insisting on zero dilution creates governance conflict downstream.',
    ],
    successMetric:
      'Locked Stage_1_Profile_Ambition_Artifact: verified mirror, baselines, Rich vs. King scope, and agent operating mode.',
    visual: {
      type: 'matrix_2x2',
      ariaLabel: 'Rich versus King two-by-two matrix of control versus scale and valuation creation',
      caption:
        'HBS Rich vs. King: Autonomy Asset (King), Venture Titan, High-Risk Trap, and Wealth Maximizer (Rich) across Control/Autonomy × Scale & Valuation Creation.',
    },
  },
  mindset: {
    title: 'Mindset & Archetype',
    whyItMatters:
      'Stage 2 evaluates your default problem-solving orientation, strategic lens, and cognitive risk profile so the workspace can attach automated bias guardrails before ideation.',
    methodName: '5 Standard Mindset Anchors + 5 Resume-Grounded Dynamic Probes',
    methodBlurb:
      'Synthesize five fixed anchors with five adaptive probes from your Stage 1 Profile & Ambition artifact to classify your primary archetype.',
    example:
      'An Emerging Tech Pioneer with high build velocity gets LOCK_IDE_TAB until 15 sales-discovery transcripts are verified.',
    pitfalls: ['Treating this as a personality quiz instead of an execution bias check.'],
    visual: {
      type: 'radar_5',
      ariaLabel: 'Five-axis founder archetype radar',
      caption:
        'Emerging Tech Pioneer, Deep Domain Expert, Hustler / GTM Machine, Trend Spotter, and Mission-Driven Solver.',
    },
  },
  capability: {
    title: 'Capability & Passion',
    whyItMatters:
      'Stage 3 transitions from mindset into an objective execution audit—quantifying hard capabilities, running the Venture Ikigai Passion Audit, and generating a Capability & Gap Mitigation Report.',
    methodName: 'Verified competency scores + Venture Ikigai',
    methodBlurb:
      'Self-rate six Day-0→MVP competencies (1–5). The workspace calibrates those ratings against your Stage 1 profile and public competency frameworks into verified scores.',
    example:
      'High Technical Architecture + Domain scores with an Outbound GTM gap routes Agent SDR Mode mitigation.',
    pitfalls: ['Inflating self-scores without evidence from your Stage 1 profile.'],
    visual: {
      type: 'ikigai',
      ariaLabel: 'Venture Ikigai four-circle passion and capability diagram',
      caption:
        'Venture Ikigai: What You Love, What You Are Great At, What The World Needs, What You Get Paid For.',
    },
  },
  fmf: {
    title: 'FMF Synthesis',
    whyItMatters:
      'Stage 4 completes Phase 1 via Agent Auto-Inheritance—synthesizing Stages 1–3 with three domain anchors to compute Founder–Market Fit and lock the Phase 1 Master Artifact for Ideation.',
    methodName: 'NFX 4-Vector + Market Opportunity vs. Founder Fit Matrix',
    methodBlurb:
      'Lock macro domain parameters (industry, buyer class, value vector). The workspace applies the public NFX 4-vector lens and a Market Opportunity × Founder Fit matrix, then sets Green / Yellow / Red stage gates.',
    example:
      'Moderate FMF in the Niche Cash-Flow Zone unlocks Ideation with Agent SDR and out-of-network mitigations attached.',
    pitfalls: [
      'Forcing a VC-scale domain when your King orientation and SOM do not match.',
      'Locking a micro-niche too early—Phase 2 Ideation surfaces that through market data.',
    ],
    visual: {
      type: 'matrix_2x2',
      ariaLabel: 'Market opportunity versus founder-market fit two-by-two matrix',
      caption:
        'Venture Sweet Spot · Niche Cash-Flow Zone · Outbound Grind · Graveyard Trap.',
    },
  },
};

export const founderFitPlaceholders = {
  formTitle: 'Questionnaire',
  formBody: 'Form fields for this section land in the next build phase. Continue to preview the diagnosis layout.',
  diagnosisTitle: 'Diagnosis preview',
  diagnosisBody: 'Live scores and structured panels will appear here after the questionnaire is implemented.',
  lockedStageTitle: 'Stage locked',
  lockedStageBody: 'Complete Founder Fit Assessment to unlock this stage.',
} as const;

export const profileFormCopy = {
  ingestionTitle: 'Stage 1 Profile Ingestion',
  ingestionHelp:
    'Upload your Resume/CV or a detailed bio document. We extract employment tenure, past ACVs, technical stack, team management scale, and project achievements to autofill the Instant Profile Mirror.',
  uploadLabel: 'Drag & drop Resume / CV / detailed bio',
  uploadHint:
    'Supports PDF or DOCX (Max 10MB). Resume or detailed bio preferred. Extracts: employment tenure, past ACVs, technical stack, team management scale, and project achievements.',
  parsePending: 'Parsing your document for Instant Profile Mirror suggestions…',
  parsePendingHint: 'Please wait — the next step unlocks when extraction finishes.',
  parseReady:
    "I've ingested your resume/bio. Review the Instant Profile Mirror below — edit any bullet that needs correction.",
  parseFailed:
    'Could not auto-fill from your document. Enter the Instant Profile Mirror manually — you can still continue.',
  mirrorTitle: 'Instant Profile Mirror',
  mirrorHelp:
    '3-bullet background snapshot for founder verification. Edit freely, then confirm before baselines.',
  mirrorAgentLeadIn:
    'Here is your background snapshot. Does this capture your background accurately, or would you like to adjust any details before we proceed?',
  baselinesTitle: 'Baseline Inputs',
  baselinesHelp:
    'Operational constraints that documents cannot reveal — including your primary market region for research routing. If a resume/bio is uploaded, execution history is auto-populated for quick verification.',
  prompts: {
    superpower:
      'What is your single highest-leverage execution capability when working under pressure?',
    warmNetwork:
      'How many decision-makers in your target market could you get on a 20-minute call by Friday without cold outreach?',
    runwayMonths:
      'How many months of personal financial runway do you have committed to this venture?',
    commitment: 'Operational commitment',
    validationBudget:
      'What capital budget have you allocated for validation (landing pages, ads, user incentives) prior to revenue?',
    primaryMarketRegion:
      'Which geography will you primarily sell into / research first? (Routes Ideation and Market Research source packs.)',
    executionHistory:
      'Review your auto-extracted 24-month execution log (shipped side projects, internal tools, startups).',
    ventureArchetype:
      'What is the primary financial milestone for this venture over the next 3–5 years?',
    richVsKing:
      'If forced to choose between these two long-term outcomes in Year 4, which would you select?',
    dilution:
      'How open are you to taking institutional VC money, giving up board seats, or recruiting co-founders to increase growth velocity?',
    agentSuperpowers: 'Primary Agent Superpowers (Select up to 2)',
    pushback: 'Agent Pushback & Accountability Intensity',
  },
  promptHelp: {
    superpower:
      'Pick the capability you personally execute at a high level — not a team you can hire. This steers pathway recommendations and agent pushback.',
    warmNetwork:
      'Count only people in your intended buyer / ICP market (same industry, buyer class, or geo) who would take a warm intro call this week — not friends outside the market.',
    runwayMonths:
      'Personal cash you can sustain without salary from this venture. Scroll the page freely — use the field arrows or type; mouse-wheel will not change the number.',
    commitment:
      'Hours you can reliably protect each week for discovery and build. Side-hustle hours change interview targets and stage-gate timing.',
    validationBudget:
      'Cash reserved for smoke tests before revenue — landing pages, ads, incentives. Not your total runway.',
    primaryMarketRegion:
      'Primary sales / research geography. Ideation and market-research source packs route to this region first.',
    executionHistory:
      'Evidence of shipping in the last ~24 months. Edit auto-extracted bullets so they match what you actually shipped.',
    ventureArchetype:
      'Sets growth vs cash-flow expectations used later in Rich vs. King and dilution diagnostics.',
    richVsKing:
      'HBS framing: “Rich” optimizes for financial upside with shared control; “King” optimizes for control and independence.',
    dilution:
      'Signals openness to VC, board seats, and co-founders — used when recommending venture vs lifestyle paths.',
    agentSuperpowers:
      'Up to two jobs you want the workspace agent to own. Fewer, sharper selections produce better pushback.',
    pushback:
      'How hard the agent should challenge assumptions. Higher intensity flags tarpits and N=1 bias more aggressively.',
  },
  governanceTitle: 'Venture Scope & HBS Rich vs. King Diagnostic',
  governanceHelp:
    "Step 3 evaluates venture scale ambitions alongside Noam Wasserman's Rich vs. King Framework (Harvard Business School) to align financial targets, equity dilution tolerance, and governance expectations.",
  agentTitle: 'Agent Operating Mode & Pushback Calibration',
  agentHelp:
    'Select the primary operational responsibilities to delegate to the agent workspace and define accountability pushback intensity.',
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  continueDiagnosisLabel: 'Continue to diagnosis',
  confirmMirrorLabel:
    'Does this capture your background accurately, or would you like to adjust any details before we proceed? (Confirm to continue)',
  lockLabel: 'Complete Profile & Ambition',
} as const;

/** Stage 1 questionnaire is split into separate pages. */
export const profileFormPages = [
  {
    id: 'ingestion',
    label: 'Data collection',
    title: 'Resume / Bio Ingestion',
    blurb: 'Upload your Resume/CV or detailed bio document for extraction.',
  },
  {
    id: 'mirror',
    label: 'Extraction validation',
    title: 'Instant Profile Mirror',
    blurb: 'Review and confirm the extracted background snapshot before baselines.',
  },
  {
    id: 'baselines',
    label: 'Initial questionnaire',
    title: 'Baseline Inputs',
    blurb:
      'Capture operational constraints and primary market region that documents and links cannot reveal.',
  },
  {
    id: 'scope',
    label: 'HBS & Venture Scope',
    title: 'Venture Scope & HBS Rich vs. King',
    blurb:
      'Set financial archetype, Rich vs. King preference, dilution openness, and agent operating mode.',
  },
] as const;

export type ProfileFormPageId = (typeof profileFormPages)[number]['id'];

export const profileOptions = {
  superpowers: [
    { value: 'full_stack_ai', label: 'Full-Stack Architecture / AI Systems' },
    { value: 'enterprise_sales', label: 'Enterprise Sales / Outbound GTM' },
    { value: 'product_ux', label: 'Product UI/UX & Workflow Design' },
    { value: 'domain_ops', label: 'Domain Operations & Compliance' },
  ],
  warmNetwork: [
    { value: '0_2', label: '0–2: Low immediate network access' },
    { value: '3_10', label: '3–10: Moderate warm network access' },
    { value: '11_25', label: '11–25: High domain network access' },
    { value: '25_plus', label: '25+: Elite network wedge' },
  ],
  commitment: [
    { value: 'full_time', label: 'Full-Time (40+h/wk)' },
    { value: 'part_time', label: 'Part-Time (15-30h/wk)' },
    { value: 'side_hustle', label: 'Side-Hustle (<15h/wk)' },
  ],
  validationBudget: [
    { value: '0_500', label: '$0 – $500: Pure organic / bootstrap' },
    { value: '500_2500', label: '$500 – $2,500: Standard validation budget' },
    { value: '2500_plus', label: '$2,500 – $10,000+: Aggressive smoke testing' },
  ],
  primaryMarketRegion: [
    { value: 'IN', label: 'India' },
    { value: 'US', label: 'United States' },
    { value: 'EU', label: 'European Union' },
    { value: 'UK', label: 'United Kingdom' },
    { value: 'GLOBAL', label: 'Global / multi-region' },
    { value: 'OTHER', label: 'Other / not listed' },
  ],
  ventureArchetype: [
    {
      value: 'venture_scale',
      label:
        'Option A (Venture-Scale Startup): Build a venture-backed company targeting a $100M+ valuation and institutional capital.',
    },
    {
      value: 'bootstrapped_cashflow',
      label:
        'Option B (Bootstrapped Cash-Flow Asset): Build a high-margin software asset generating $10k–$100k+/month in recurring revenue with 100% equity retention.',
    },
    {
      value: 'side_hustle',
      label:
        'Option C (Part-Time Side Hustle): Build an automated tool generating $2k–$10k/month in supplemental passive income.',
    },
  ],
  richVsKing: [
    {
      value: 'rich',
      label:
        'Option A ("Rich" Focus): Own 15% of a $200M company after raising $30M in VC funding, with a board of directors that has authority to hire/fire executives.',
    },
    {
      value: 'king',
      label:
        'Option B ("King" Focus): Own 100% of a $5M company generating $2M in annual founder dividends, with zero board oversight or investor dilution.',
    },
  ],
  dilution: [
    {
      value: 'high',
      label:
        'High Openness (Rich Orientation): Open to co-founders, VC dilution, and board governance to maximize valuation scale.',
    },
    {
      value: 'selective',
      label:
        'Selective Openness: Open to non-dilutive capital or strategic advisors, but hesitant to yield voting control.',
    },
    {
      value: 'zero',
      label:
        'Zero Openness (King Orientation): Sole founder preference; zero VC dilution; 100% operational control retained.',
    },
  ],
  agentSuperpowers: [
    {
      value: 'gatekeeper',
      label:
        'A. The Strict Gatekeeper & Venture Partner: Enforce stage gates, challenge assumptions, block premature coding, and keep execution accountable to validation metrics.',
    },
    {
      value: 'research',
      label:
        'B. The Research & Synthesis Engine: Auto-scrape competitor reviews, execute market sizing, and synthesize customer discovery transcripts into structured data.',
    },
    {
      value: 'gtm_sdr',
      label:
        'C. The GTM & Outbound SDR: Draft unbiased discovery interview scripts, build prospect lists, and generate smoke-test landing copy and cold outbound templates.',
    },
    {
      value: 'technical_architect',
      label:
        'D. The Technical Architect & Prototyper: Convert discovery requirements into technical specs, generate low-code/pretotyping assets, and architect initial MVP schemas/APIs.',
    },
  ],
  pushback: [
    {
      value: 'high',
      label:
        'High Pushback (Aggressive Partner): Intercept unvalidated assumptions immediately, flag logical fallacies, and block phase progression until validation data is verified.',
    },
    {
      value: 'moderate',
      label:
        'Moderate Guidance (Balanced Co-Pilot): Highlight risks and offer suggestions, but allow manual overrides when requested.',
    },
    {
      value: 'low',
      label:
        'Low Friction (Execution Assistant): Focus strictly on task execution and data processing with minimal pushback on strategy.',
    },
  ],
  linkFields: [
    {
      id: 'linkedinUrl',
      label: 'LinkedIn URL',
      placeholder: 'https://linkedin.com/in/founder-profile',
    },
    {
      id: 'githubUrl',
      label: 'GitHub URL',
      placeholder: 'https://github.com/founder-username',
    },
    {
      id: 'portfolioUrl',
      label: 'Portfolio/Web',
      placeholder: 'https://founder-domain.com',
    },
    {
      id: 'twitterUrl',
      label: 'Twitter/X',
      placeholder: 'https://x.com/founder-handle',
    },
  ],
  mirrorFields: [
    { id: 'domainTenure', label: 'Domain Tenure & Track Record' },
    { id: 'techStack', label: 'Technical Stack & Build Velocity' },
    { id: 'distribution', label: 'Distribution & Network Footprint' },
  ],
} as const;

export const mindsetFormCopy = {
  anchorsTitle: 'The 5 Standard Mindset Anchors',
  anchorsHelp:
    'These five fixed questions establish baseline comparative metrics across all founders, evaluating how they naturally identify opportunities, handle pivots, approach shipping velocity, allocate capital, and view competitive moats.',
  probesTitle: 'Resume-Grounded Dynamic Probes',
  probesHelp:
    'These five adaptive probes are generated from your Stage 1 Profile & Ambition artifact (resume signals, technical tier, distribution access, and pushback preferences).',
  prompts: {
    spark:
      'When you picture launching a breakthrough venture, what initial spark excites you most?',
    pivotPersist:
      'If 20 discovery interviews reveal zero willingness-to-pay for your initial concept, what is your reaction?',
    speedPerfection:
      'How do you handle shipping software that feels incomplete or visually unpolished?',
    allocation50k:
      'If given $50,000 on Day 1 that must be spent in 30 days, where does the majority go?',
    defensibilityLocus:
      'Where do you believe a startup\'s ultimate long-term moat comes from?',
  },
  promptHelp: {
    spark:
      'Your default opportunity lens — tech primitive, lived domain pain, distribution wedge, or macro trend. It weights Ideation pathway recommendations.',
    pivotPersist:
      'Honest default under falsification. High persistence without evidence raises tarpit risk; fast pivots need enough runway to re-test.',
    speedPerfection:
      'Bias toward shipping incomplete work vs polishing. Affects MVP scope pressure and agent accountability tone.',
    allocation50k:
      'Reveals whether you default to product build, demand tests, talent, or brand. Used when calibrating validation spend advice.',
    defensibilityLocus:
      'Where you believe durable advantage comes from (data, workflow lock-in, brand, regulation). Shapes moat language in later phases.',
  },
  anchorTitles: {
    spark: '1. Primary Strategic Spark',
    pivotPersist: '2. Pivot vs. Persistence Threshold',
    speedPerfection: '3. Speed vs. Perfection Trade-off',
    allocation50k: '4. $50k Capital Allocation Test',
    defensibilityLocus: '5. Locus of Defensibility',
  },
  saveDraftLabel: 'Save draft',
  continueDiagnosisLabel: 'Continue to diagnosis',
  continueReportLabel: 'Continue to report',
  lockLabel: 'Complete Mindset & Archetype',
  acknowledgeLabel: 'I understand these guardrails',
  reportTitle: 'Stage 2: Mindset & Archetype Report',
} as const;

export const mindsetAnchorOptions = {
  spark: [
    {
      value: 'tech_driven',
      label:
        'A (Tech-Driven): Applying a novel technology primitive to a legacy market.',
    },
    {
      value: 'domain_driven',
      label:
        'B (Domain-Driven): Eliminating an excruciating operational headache I lived through.',
    },
    {
      value: 'gtm_driven',
      label:
        'C (GTM-Driven): Out-marketing competitors using an unfair distribution wedge.',
    },
    {
      value: 'trend_driven',
      label:
        'D (Trend-Driven): Riding a fast-growing macro/regulatory tailwind.',
    },
    {
      value: 'mission_driven',
      label:
        'E (Mission-Driven): Solving a deep human/societal problem I care about.',
    },
  ],
  pivotPersist: [
    {
      value: 'tech_driven',
      label: 'A: Apply the underlying tech stack to a different industry.',
    },
    {
      value: 'domain_driven',
      label: 'B: Dig deeper into the domain for an adjacent operational pain.',
    },
    {
      value: 'gtm_driven',
      label:
        'C: Shift positioning/pricing to test if it\'s a sales messaging issue.',
    },
    {
      value: 'trend_driven',
      label: 'D: Move immediately to a higher-momentum market trend.',
    },
    {
      value: 'mission_driven',
      label: 'E: Double down to find the specific niche that shares my passion.',
    },
  ],
  speedPerfection: [
    {
      value: 'extremely_comfortable',
      label:
        'A: Extremely comfortable—if customers aren\'t embarrassed by V1, we launched too late.',
    },
    {
      value: 'moderately_comfortable',
      label:
        'B: Moderately comfortable—the core logic must be rock solid, but UI can be lean.',
    },
    {
      value: 'uncomfortable',
      label:
        'C: Uncomfortable—bugs or poor design ruin brand credibility early.',
    },
  ],
  allocation50k: [
    {
      value: 'tech_driven',
      label: 'A: R&D, custom engineering, and technical infrastructure.',
    },
    {
      value: 'domain_driven',
      label: 'B: Domain experts, industry data access, and warm introduction wedges.',
    },
    {
      value: 'gtm_driven',
      label:
        'C: Aggressive GTM testing, paid user acquisition, and landing page experiments.',
    },
    {
      value: 'trend_driven',
      label: 'D: PR, broad positioning, and high-visibility trend presence.',
    },
    {
      value: 'mission_driven',
      label: 'E: Community building, customer co-creation, and user stipends.',
    },
  ],
  defensibilityLocus: [
    {
      value: 'tech_driven',
      label: 'A: Proprietary technical architecture and IP.',
    },
    {
      value: 'domain_driven',
      label: 'B: Deep domain workflow integration and high switching costs.',
    },
    {
      value: 'gtm_driven',
      label: 'C: Distribution speed, brand dominance, and low CAC.',
    },
    {
      value: 'trend_driven',
      label: 'D: First-mover network effects in an emerging category.',
    },
    {
      value: 'mission_driven',
      label: 'E: Mission alignment, community loyalty, and customer love.',
    },
  ],
} as const;

/** Probe templates with {{variable}} interpolation. Rule engine selects a set of 5. */
export const mindsetProbeTemplates = {
  zero_income_resilience: {
    id: 'zero_income_resilience',
    theme: 'Canonical 1-Year Zero-Income Resilience Probe',
    prompt:
      'What specific problem space, industry workflow, or target user group would you be genuinely energized to research, build for, and speak with every day for a full year—even if the venture generated zero revenue for the entire first 12 months?',
    always: true,
  },
  solution_first_bias: {
    id: 'solution_first_bias',
    theme: 'Solution-First Resume Grounding Probe',
    prompt:
      'Your resume and GitHub highlight extensive work building {{tech_stack_signal}}. In your past projects, at what point did you validate buyer willingness-to-pay relative to writing production code? What explicit rule will prevent you from over-architecting backend systems before completing Phase 2 discovery?',
  },
  architecture_over_customer: {
    id: 'architecture_over_customer',
    theme: 'Architecture-Over-Customer Bias Audit',
    prompt:
      'Given your {{superpower}} build profile and a warm network of {{warm_network}} decision-makers, when tradeoffs appear between refining architecture and completing Phase 2 discovery interviews, which do you choose first—and what hard stop will keep you from coding past an unverified customer problem?',
  },
  n1_employer_bias: {
    id: 'n1_employer_bias',
    theme: 'N=1 Former Employer Milestone Bias Test',
    prompt:
      'On your resume, {{domain_tenure_signal}}. How will we verify that the workflow bottlenecks and custom software workarounds you observed there are universal industry problems rather than legacy friction unique to your former employer\'s internal stack?',
  },
  corporate_vs_startup_speed: {
    id: 'corporate_vs_startup_speed',
    theme: 'Corporate Process vs. Startup Speed Vulnerability',
    prompt:
      'With {{domain_tenure_signal}}, which corporate process habit are you most at risk of importing into this venture—and what explicit 30-day behavior change will force startup-speed execution instead?',
  },
  scope_compression: {
    id: 'scope_compression',
    theme: 'Scope Compression & Delegation Test',
    prompt:
      'You are targeting {{financial_target}} on a {{commitment_hours}} schedule. Which core execution responsibilities (e.g., discovery list building, cold outbound drafting, technical spec generation) are you willing to fully hand over to automated agent workflows on Day 1?',
  },
  gatekeeper_receptivity: {
    id: 'gatekeeper_receptivity',
    theme: 'Intellectual Agility & Receptivity Test',
    prompt:
      'You selected High Pushback Mode. If our Phase 1 market analysis reveals that your target domain space has an unviable TAM ($< $5M ARR) or poor unit economics, will you pivot the domain immediately or request a manual override?',
  },
  distribution_wedge: {
    id: 'distribution_wedge',
    theme: 'Distribution Wedge Validation Probe',
    prompt:
      'With a warm network of {{warm_network}} target decision-makers, who are the first five people you will ask for introductions—and what concrete ask will you make in the first week?',
  },
} as const;

export const mindsetArchetypeLabels = {
  tech_driven: 'Emerging Tech Pioneer',
  domain_driven: 'Deep Domain Expert',
  gtm_driven: 'Hustler & GTM Machine',
  trend_driven: 'Trend Spotter & Arbitrageur',
  mission_driven: 'Mission-Driven Solver',
} as const;

/** Guardrails attached from primary archetype (static CMS table). */
export const mindsetGuardrailMap: Record<
  keyof typeof mindsetArchetypeLabels,
  Array<{ id: string; label: string; bias: string }>
> = {
  tech_driven: [
    {
      id: 'LOCK_IDE_TAB',
      label:
        'LOCK_IDE_TAB: Code generation locked in Phase 4 until 15 sales-discovery transcripts are verified in Phase 2.',
      bias: 'Solution-First Bias: Building complex technical architectures for non-existent market problems.',
    },
    {
      id: 'MANDATE_ROI_MAP',
      label:
        'MANDATE_ROI_MAP: Require explicit quantitative ROI ($ or hrs saved) mapping for all Phase 3 hypotheses.',
      bias: 'Potential over-engineering of technical infrastructure before demand validation.',
    },
  ],
  domain_driven: [
    {
      id: 'MANDATE_OUT_OF_NETWORK',
      label:
        'MANDATE_OUT_OF_NETWORK: Require >50% of Phase 2 discovery interviews to come from non-network companies.',
      bias: 'N=1 Workflow Bias: Assuming a hyper-specific past employer friction point represents a broad market.',
    },
  ],
  gtm_driven: [
    {
      id: 'HIGH_INTENT_GATE',
      label:
        'HIGH_INTENT_GATE: Require paid deposits or signed LOIs in Phase 4 rather than surface email waitlists.',
      bias: 'Vanity Traction Bias: Prioritizing signups and pitch hype while ignoring product usage retention.',
    },
  ],
  trend_driven: [
    {
      id: 'TAM_DURABILITY_CHECK',
      label:
        'TAM_DURABILITY_CHECK: Execute bottom-up TAM durability audit checking multi-year revenue stability.',
      bias: 'Fad-Chasing & Low Defensibility: Entering wave markets without long-term recurring revenue moats.',
    },
  ],
  mission_driven: [
    {
      id: 'PRICING_ELASTICITY_TEST',
      label:
        'PRICING_ELASTICITY_TEST: Mandate quantitative willingness-to-pay validation before locking Value Prop Maps.',
      bias: 'Monetization Blindness: Refusing to pivot away from unviable customer segments due to emotion.',
    },
  ],
};

export const capabilityFormCopy = {
  selfEvalTitle: 'Hard Skill Self-Evaluation',
  selfEvalHelp:
    'Rate yourself 1–5 across the six competencies required to take a venture from Day 0 to MVP. The workspace will verify those ratings against your Stage 1 profile and established public frameworks (for example YC technical velocity, NFX distribution, Gallup EPIC / EP10 themes, and HBS product execution).',
  ikigaiTitle: 'Canonical Passion & Resilience Audit (Venture Ikigai)',
  ikigaiHelp:
    'Three reflection prompts ensure verified execution capability is aimed at a domain of deep intrinsic motivation.',
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  continueDiagnosisLabel: 'Continue to diagnosis',
  lockLabel: 'Complete Capability & Passion',
  acknowledgeLabel: 'I acknowledge this Capability & Gap Mitigation Report',
  reportTitle: 'Stage 3: Capability & Gap Mitigation Report',
  bandsHelp:
    'Scores are grouped into Superpowers, Core Strengths, and Execution Gaps so the workspace can route mitigations.',
} as const;

/** Stage 3 questionnaire is split into separate pages. */
export const capabilityFormPages = [
  {
    id: 'self_eval',
    label: 'Hard skill self-eval',
    title: 'Hard Skill Self-Evaluation & Resume-Seeded Verification',
    blurb:
      'Self-assess six core venture competencies. Stage 1 resume/footprint signals seed verified scores.',
  },
  {
    id: 'ikigai',
    label: 'Venture Ikigai',
    title: 'Venture Ikigai Passion Audit',
    blurb:
      'Complete the zero-capital, zero-income resilience, and effortless-work reflections.',
  },
] as const;

export type CapabilityFormPageId = (typeof capabilityFormPages)[number]['id'];

export const capabilityCompetencies = [
  {
    id: 'tech',
    label: '1. Technical Architecture',
    focus: 'System design, database schemas, AI models, full-stack velocity.',
    footprintSignal:
      'GitHub commit history, primary languages, backend/AI stack depth, technical titles.',
    frameworkBenchmark: 'YC Technical Velocity Index',
  },
  {
    id: 'gtm',
    label: '2. Outbound GTM & Sales',
    focus: 'Enterprise sales, cold outbound, positioning, discovery calls.',
    footprintSignal:
      'Closed ACV history ($10k–$50k+), sales quotas, LinkedIn connections, growth titles.',
    frameworkBenchmark: 'NFX Distribution Wedge Matrix',
  },
  {
    id: 'domain',
    label: '3. Domain & Regulatory',
    focus: 'Workflow nuances, compliance rules, buyer psychology, legacy software.',
    footprintSignal:
      'Exact industry tenure (years), past specialized employer roles, domain certifications.',
    frameworkBenchmark: 'Gallup EP10 Knowledge Theme',
  },
  {
    id: 'product_ux',
    label: '4. Product & UX Design',
    focus: 'User story mapping, wireframing, PRD creation, onboarding design.',
    footprintSignal:
      'Shipped product portfolio, Figma/design asset trails, product lead history.',
    frameworkBenchmark: 'HBS Product Execution Benchmark',
  },
  {
    id: 'ops',
    label: '5. Operations & Governance',
    focus: 'Financial modeling, entity setup, legal contracts, vendor management.',
    footprintSignal:
      'Prior founder history, past P&L responsibility, budget management scale.',
    frameworkBenchmark: 'Kolbe A Follow-Through Metric',
  },
  {
    id: 'capital',
    label: '6. Capital & Investor Readiness',
    focus: 'Deck narrative, financial unit economics, pitch delivery, VC network.',
    footprintSignal:
      'Crunchbase track record, prior fundraising rounds, angel investor network overlap.',
    frameworkBenchmark: 'EP10 Risk & Acumen Benchmark',
  },
] as const;

export const capabilitySelfScoreOptions = [
  { value: '1', label: '1 — Novice / no hands-on execution' },
  { value: '2', label: '2 — Developing / need heavy guidance' },
  { value: '3', label: '3 — Competent / can execute with support' },
  { value: '4', label: '4 — Strong / self-sufficient operator' },
  { value: '5', label: '5 — Expert / top-decile unfair advantage' },
] as const;

export const capabilityIkigaiFields = [
  {
    id: 'zeroCapitalProblem',
    label: '1. The Zero-Capital-Constraint Test (What You Love)',
    help: 'If money were no object—if you had $100M in venture funding and zero financial risk—what specific industry friction, workflow inefficiency, or technical problem would you choose to solve today?',
  },
  {
    id: 'zeroIncomeResilience',
    label: '2. The 1-Year Zero-Income Resilience Test (Resilience Anchor)',
    help: 'What specific problem space or target user group would you willingly spend 12 months researching, building for, and speaking with every single day—even if the venture generated zero revenue for the entire first year?',
  },
  {
    id: 'effortlessWork',
    label: '3. The Effortless Work Inventory (Intrinsic Energy)',
    help: 'Think back over the last 3 years: what is one project, task, or domain topic where you worked late into the night without feeling burnt out because the work itself was intrinsically rewarding?',
  },
] as const;

/** Static framework priors on a 1–5 scale (MVP; later tunable). */
export const capabilityFrameworkBenchmarks: Record<string, number> = {
  tech: 3.2,
  gtm: 2.8,
  domain: 3.0,
  product_ux: 3.0,
  ops: 2.9,
  capital: 2.5,
};

/** Gap → four-channel mitigation playbook (CMS). */
export const capabilityMitigationPlaybook: Record<
  string,
  {
    agent: string;
    fractional: string;
    cofounder: string;
    upskill: string;
  }
> = {
  tech: {
    agent: 'Agent auto-generates DB schemas, API specs, and low-code integrations.',
    fractional: 'Fractional CTO for architecture reviews (2–5 hrs/mo).',
    cofounder: 'Recruit Technical Co-Founder if product is DeepTech/Infra.',
    upskill: '5-day crash course on low-code & AI primitives.',
  },
  gtm: {
    agent:
      'Agent SDR Mode: Auto-builds buyer prospect lists & drafts outbound cold sequences.',
    fractional: 'GTM Sales Advisor (0.25% equity) for warm pilot introductions.',
    cofounder: 'Recruit Commercial Co-Founder if targeting High-ACV Enterprise.',
    upskill: '"Mom Test" discovery call coaching module.',
  },
  product_ux: {
    agent: 'Agent converts PRDs into Tailwind UI / component layout code.',
    fractional: 'Design sprint contractor for V1 component design system polish.',
    cofounder: 'Unnecessary for V1 MVP stage.',
    upskill: 'Apply pre-built UI design systems (Shadcn/MUI).',
  },
  domain: {
    agent: 'Agent auto-scrapes G2, Capterra, and Reddit for industry pain taxonomies.',
    fractional: 'Domain Advisor with deep buyer network for industry validation.',
    cofounder: 'Recruit Domain Insider Co-Founder for specialized verticals.',
    upskill: 'Expand Phase 2 requirement to 35+ discovery interviews.',
  },
  ops: {
    agent: 'Agent drafts entity checklists, vendor matrices, and 12-month burn models.',
    fractional: 'Fractional COO / ops advisor for cadence and vendor governance.',
    cofounder: 'Optional ops co-founder only if delivery complexity is primary risk.',
    upskill: '90-day ops ritual pack: WIP limits, weekly delivery scorecard.',
  },
  capital: {
    agent: 'Agent drafts unit-econ worksheets and deck narrative outlines.',
    fractional: 'Capital advisor office hours before any fundraising narrative.',
    cofounder: 'Unnecessary until post-FMF Green light for institutional raise.',
    upskill: 'Complete EP10-style risk & acumen literacy module.',
  },
};

export const fmfFormCopy = {
  intakeLeadIn:
    'Before generating your Founder-Market Fit diagnostic, let\'s lock your macro domain parameters. We do not need a locked micro-niche or specific feature set yet—Phase 2 Ideation will surface those through market data.',
  anchorsTitle: 'Minimal Domain & Industry Anchor Intake',
  anchorsHelp:
    'Three high-level inputs only. NFX vectors and the 2×2 matrix auto-inherit Stages 1–3—no redundant survey questions.',
  prompts: {
    broadIndustry: 'What macro industry or sector do you plan to explore?',
    broadIndustryOther: 'Describe your industry or sector',
    buyerClass: 'What broad tier of customer do you expect to serve?',
    primaryValueVector: 'What primary outcome are you most energized to deliver?',
  },
  promptHelp: {
    broadIndustry:
      'Macro sector only — not a micro-niche. Used for competitor scraping and Phase 2 discovery routing. Choose Other if your sector is missing, then describe it.',
    broadIndustryOther:
      'Name the industry in plain language (e.g. “agricultural supply-chain SaaS for mid-market distributors”).',
    buyerClass:
      'Rough ACV tier you expect to sell into. Maps to Rich vs. King targets and acceptable GTM friction.',
    primaryValueVector:
      'The outcome you are most energized to sell — cost cut, revenue lift, risk/compliance, or workflow productivity.',
  },
  industryOtherPlaceholder: 'e.g. Agricultural supply-chain SaaS, legal ops for mid-market firms…',
  anchorTitles: {
    broadIndustry: '1. Broad Industry Space',
    buyerClass: '2. Target Buyer Class',
    primaryValueVector: '3. Primary Value Vector',
  },
  saveDraftLabel: 'Save draft',
  continueLabel: 'Continue',
  continueDiagnosisLabel: 'Continue to diagnosis',
  continueReportLabel: 'Continue to report',
  lockLabel: 'Lock Phase 1',
  redRemediationTitle: 'Red light — Ideation blocked',
  redRemediationBody:
    'Your current domain shows Weak FMF or a Graveyard Trap quadrant. Block Phase 2 Ideation in this domain. Return to Stage 1 to select a different problem space, or recruit a co-founder / strengthen prior stages before unlocking.',
  unlockedIdeationHint: 'Ideation is unlocked. Open the Ideation tab to continue.',
  reportTitle: 'Stage 4: FMF Synthesis & Gateway Report',
  reportBandsHelp:
    'FMF is summarized as Strong, Moderate, or Weak and placed on a Market Opportunity × Founder Fit matrix to set the Phase 2 stage-gate.',
} as const;

/** Stage 4 questionnaire is split into separate domain-anchor pages. */
export const fmfFormPages = [
  {
    id: 'industry',
    label: 'Broad industry',
    title: '1. Broad Industry Space',
    blurb: 'Define the macro industry boundary for competitor scraping and Phase 2 discovery.',
  },
  {
    id: 'buyer',
    label: 'Target buyer class',
    title: '2. Target Buyer Class',
    blurb: 'Maps to Stage 1 Rich vs. King targets and dictates acceptable GTM friction.',
  },
  {
    id: 'value',
    label: 'Primary value vector',
    title: '3. Primary Value Vector',
    blurb: 'Informs Phase 3 Value Proposition design and pretotype test copy.',
  },
] as const;

export type FmfFormPageId = (typeof fmfFormPages)[number]['id'];

export const fmfDomainOptions = {
  broadIndustry: [
    { value: 'proptech', label: 'PropTech / Commercial Real Estate' },
    { value: 'fintech', label: 'FinTech / Financial Services' },
    { value: 'healthtech', label: 'HealthTech / Life Sciences' },
    { value: 'devtools', label: 'DevTools / Developer Infrastructure' },
    { value: 'ecommerce', label: 'E-Commerce / Marketplace' },
    { value: 'b2b_saas', label: 'B2B SaaS / Horizontal Software' },
    { value: 'climate', label: 'Climate / Energy' },
    { value: 'edtech', label: 'EdTech / Learning' },
    { value: 'hrtech', label: 'HRTech / Workforce' },
    { value: 'legaltech', label: 'LegalTech / Compliance Ops' },
    { value: 'insurtech', label: 'InsurTech' },
    { value: 'logistics', label: 'Logistics / Supply Chain' },
    { value: 'manufacturing', label: 'Manufacturing / Industrial' },
    { value: 'media', label: 'Media / Content / MarTech' },
    { value: 'govtech', label: 'GovTech / Public Sector' },
    { value: 'other', label: 'Other industry / sector (describe)' },
  ],
  buyerClass: [
    {
      value: 'enterprise',
      label: 'Enterprise B2B ($50k+ ACV)',
    },
    {
      value: 'mid_market',
      label: 'Mid-Market B2B ($10k–$50k ACV)',
    },
    {
      value: 'smb',
      label: 'SMB B2B ($1k–$10k ACV)',
    },
    {
      value: 'prosumer_developer',
      label: 'Prosumer / Developer ($100–$1k ACV)',
    },
  ],
  primaryValueVector: [
    {
      value: 'cost_reduction',
      label: 'Cost Reduction & Automation',
    },
    {
      value: 'revenue_expansion',
      label: 'Direct Revenue Expansion',
    },
    {
      value: 'risk_compliance',
      label: 'Risk & Regulatory Compliance',
    },
    {
      value: 'workflow_productivity',
      label: 'Developer / Workflow Productivity',
    },
  ],
} as const;

export const fmfQuadrantCopy = {
  venture_sweet_spot: {
    label: 'Venture Sweet Spot',
    profile: 'Venture-Scale Winner',
    protocol:
      'Green Light: Fast-track to Phase 2. Full workspace build capability unlocked. Target VC-backed hyper-growth metrics.',
  },
  niche_cash_flow: {
    label: 'Niche Cash-Flow Zone',
    profile: 'Bootstrapped SaaS Asset',
    protocol:
      'Bootstrapped Path: Proceed to Phase 2 with cash-flow boundaries. Block institutional VC pitch tracks; mandate high-margin unit economics.',
  },
  outbound_grind: {
    label: 'The Outbound Grind',
    profile: 'High Friction Venture',
    protocol:
      'Yellow Light (Gap Mitigation Required): Mandate co-founder recruitment or strategic advisor wedges. Deploy Agent SDR before code generation.',
  },
  graveyard_trap: {
    label: 'The Graveyard Trap',
    profile: 'Structural Failure Risk',
    protocol:
      'Red Light (Halt Venture): Block Phase 2 Ideation in this domain. Force founder back to Stage 1 to select a different problem space.',
  },
} as const;

export const fmfTierCopy = {
  strong: {
    label: 'Strong FMF (Unfair Advantage)',
    range: 'Strong band',
    protocol: 'Green Light: Proceed to Phase 2 Ideation immediately. Standard stage-gate parameters apply.',
  },
  moderate: {
    label: 'Moderate FMF (Gap Mitigation Needed)',
    range: 'Moderate band',
    protocol:
      'Yellow Light: Proceed to Phase 2 with explicit workspace gap mitigations (Agent SDR, mandatory out-of-network interviews).',
  },
  weak: {
    label: 'Weak FMF (High Execution Risk)',
    range: 'Weak band',
    protocol:
      'Red Light: Block Phase 2 Ideation in this domain. Mandate domain pivot OR require co-founder recruitment.',
  },
} as const;
