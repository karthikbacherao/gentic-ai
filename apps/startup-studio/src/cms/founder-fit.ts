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
  description: 'Establish your founder baseline before ideation. Complete each section in order.',
  sections: [
    { id: 'profile', label: 'Profile & Ambition' },
    { id: 'mindset', label: 'Mindset & Archetype' },
    { id: 'capability', label: 'Capability & Passion' },
    { id: 'fmf', label: 'FMF Synthesis' },
  ],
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
    title: 'Profile & Ambition',
    whyItMatters:
      'We build your workspace baseline from your background and goals so later stages inherit the right constraints—without re-asking the same questions.',
    methodName: 'HBS Rich vs King + dual profile ingestion',
    methodBlurb:
      'Upload a resume and/or professional links, then answer a few unscrapable questions about runway, network, and governance preferences.',
    example: 'A technical founder targeting a bootstrapped cash-flow asset selects King orientation and High pushback mode.',
    pitfalls: [
      'Skipping resume/links forces more manual entry later.',
      'Optimistic runway estimates can unlock build plans you cannot fund.',
    ],
    successMetric: 'Verified profile mirror + governance + agent mode locked.',
    visual: {
      type: 'matrix_2x2',
      ariaLabel: 'Rich versus King two-by-two matrix of control versus scale',
      caption: 'Rich vs King: trade control/autonomy against scale and valuation.',
    },
  },
  mindset: {
    title: 'Mindset & Archetype',
    whyItMatters:
      'Founders fail in patterned ways. Naming your default orientation lets the workspace attach guardrails before you ideate.',
    methodName: 'Standard anchors + resume-grounded probes',
    methodBlurb: 'Answer five fixed mindset questions plus adaptive probes generated from your Stage 1 profile.',
    example: 'A Tech Pioneer with high build velocity gets LOCK_IDE_TAB until discovery transcripts exist.',
    pitfalls: ['Treating this as a personality quiz instead of an execution bias check.'],
    visual: {
      type: 'radar_5',
      ariaLabel: 'Five-axis founder archetype radar',
      caption: 'You will be scored across Tech, Domain, GTM, Trend, and Mission.',
    },
  },
  capability: {
    title: 'Capability & Passion',
    whyItMatters:
      'Unfair advantages and critical gaps determine whether you should build, hire, or automate next.',
    methodName: 'Verified competency scores + Venture Ikigai',
    methodBlurb: 'Self-rate six competencies; we combine resume signals into verified scores and map passion narratives.',
    example: 'High tech + domain scores with a GTM gap routes Agent SDR mitigation.',
    pitfalls: ['Inflating self-scores without evidence from your profile.'],
    visual: {
      type: 'ikigai',
      ariaLabel: 'Venture Ikigai four-circle passion and capability diagram',
      caption: 'Ikigai: what you love, what you are great at, what the world needs, what you get paid for.',
    },
  },
  fmf: {
    title: 'FMF Synthesis',
    whyItMatters:
      'Founder–Market Fit decides whether Ideation unlocks in this domain—or whether you must pivot first.',
    methodName: 'NFX 4-vector + Market × Fit matrix',
    methodBlurb: 'Provide three domain anchors; the workspace auto-scores FMF from prior stages and applies Green/Yellow/Red gates.',
    example: 'Moderate FMF in a Niche Cash-Flow quadrant unlocks Ideation with gap mitigations attached.',
    pitfalls: ['Forcing a VC-scale domain when your King orientation and SOM do not match.'],
    visual: {
      type: 'matrix_2x2',
      ariaLabel: 'Market opportunity versus founder-market fit two-by-two matrix',
      caption: 'Your quadrant after scoring becomes the Ideation unlock gate.',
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
  ingestionTitle: 'Resume & professional links',
  ingestionHelp: 'Upload a PDF/DOCX (max 10MB) and/or add at least one link.',
  uploadLabel: 'Resume / CV file',
  uploadHint: 'PDF or DOCX, max 10MB',
  parsePending: 'Parsing resume for profile suggestions…',
  parseReady: 'Suggestions applied to the mirror and 24-month execution log. Please verify.',
  parseFailed: 'Could not auto-fill from resume. Enter the mirror manually — you can still continue.',
  mirrorTitle: 'Instant profile mirror',
  mirrorHelp: 'Edit these bullets so they match your background, then confirm.',
  baselinesTitle: 'Unscrapable baselines',
  governanceTitle: 'Venture scope & Rich vs King',
  agentTitle: 'Agent operating mode',
  saveDraftLabel: 'Save draft',
  continueDiagnosisLabel: 'Continue to diagnosis',
  confirmMirrorLabel: 'I confirm this mirror is accurate',
  lockLabel: 'Complete Profile & Ambition',
} as const;

export const profileOptions = {
  superpowers: [
    { value: 'full_stack_ai', label: 'Full-Stack Architecture / AI Systems' },
    { value: 'enterprise_sales', label: 'Enterprise Sales / Outbound GTM' },
    { value: 'product_ux', label: 'Product UI/UX & Workflow Design' },
    { value: 'domain_ops', label: 'Domain Operations & Compliance' },
  ],
  warmNetwork: [
    { value: '0_2', label: '0–2 warm calls' },
    { value: '3_10', label: '3–10 warm calls' },
    { value: '11_25', label: '11–25 warm calls' },
    { value: '25_plus', label: '25+ warm calls' },
  ],
  commitment: [
    { value: 'full_time', label: 'Full-Time (40+ hrs/week)' },
    { value: 'part_time', label: 'Part-Time (15–30 hrs/week)' },
    { value: 'side_hustle', label: 'Side-Hustle (<15 hrs/week)' },
  ],
  validationBudget: [
    { value: '0_500', label: '$0 – $500' },
    { value: '500_2500', label: '$500 – $2,500' },
    { value: '2500_plus', label: '$2,500 – $10,000+' },
  ],
  ventureArchetype: [
    { value: 'venture_scale', label: 'Venture-Scale Startup ($100M+ path)' },
    { value: 'bootstrapped_cashflow', label: 'Bootstrapped Cash-Flow Asset' },
    { value: 'side_hustle', label: 'Part-Time Side Hustle' },
  ],
  richVsKing: [
    { value: 'rich', label: 'Rich — own 15% of a $200M company' },
    { value: 'king', label: 'King — own 100% of a $5M cash-flow company' },
  ],
  dilution: [
    { value: 'high', label: 'High openness (co-founders / VC / board)' },
    { value: 'selective', label: 'Selective openness (advisors / non-dilutive)' },
    { value: 'zero', label: 'Zero openness (100% control)' },
  ],
  agentSuperpowers: [
    { value: 'gatekeeper', label: 'Strict Gatekeeper & Venture Partner' },
    { value: 'research', label: 'Research & Synthesis Engine' },
    { value: 'gtm_sdr', label: 'GTM & Outbound SDR' },
    { value: 'technical_architect', label: 'Technical Architect & Prototyper' },
  ],
  pushback: [
    { value: 'high', label: 'High Pushback (Aggressive Partner)' },
    { value: 'moderate', label: 'Moderate Guidance (Balanced Co-Pilot)' },
    { value: 'low', label: 'Low Friction (Execution Assistant)' },
  ],
  linkFields: [
    { id: 'linkedinUrl', label: 'LinkedIn URL', placeholder: 'https://linkedin.com/in/…' },
    { id: 'githubUrl', label: 'GitHub URL', placeholder: 'https://github.com/…' },
    { id: 'portfolioUrl', label: 'Portfolio / Website', placeholder: 'https://…' },
    { id: 'twitterUrl', label: 'Twitter / X URL', placeholder: 'https://x.com/…' },
  ],
  mirrorFields: [
    { id: 'domainTenure', label: 'Domain tenure & track record' },
    { id: 'techStack', label: 'Technical stack & build velocity' },
    { id: 'distribution', label: 'Distribution & network footprint' },
  ],
} as const;

export const mindsetFormCopy = {
  anchorsTitle: 'Standard mindset anchors',
  anchorsHelp: 'Answer all five. There is no “correct” archetype — we use this to attach guardrails.',
  probesTitle: 'Adaptive probes',
  probesHelp: 'These questions are generated from your Stage 1 profile. Answer all of them.',
  saveDraftLabel: 'Save draft',
  continueDiagnosisLabel: 'Continue to diagnosis',
  lockLabel: 'Complete Mindset & Archetype',
  acknowledgeLabel: 'I understand these guardrails',
} as const;

export const mindsetAnchorOptions = {
  spark: [
    { value: 'build_tech', label: 'Building novel technology / systems' },
    { value: 'solve_domain', label: 'Solving a domain problem I know intimately' },
    { value: 'win_market', label: 'Winning a market race / distribution game' },
    { value: 'ride_wave', label: 'Riding a major platform or macro wave' },
    { value: 'mission', label: 'Advancing a mission / cause I care about' },
  ],
  pivotPersist: [
    { value: 'persist_hard', label: 'Persist hard — double down on the original thesis' },
    { value: 'pivot_fast', label: 'Pivot fast when evidence contradicts the thesis' },
    { value: 'iterate_narrow', label: 'Iterate narrowly — keep customers, change packaging' },
  ],
  speedPerfection: [
    { value: 'ship_ugly', label: 'Ship ugly and learn in market' },
    { value: 'craft_first', label: 'Craft first — quality before exposure' },
    { value: 'balanced', label: 'Balanced — MVP quality bar, then iterate' },
  ],
  allocation50k: [
    { value: 'build_product', label: 'Build product / hire engineers' },
    { value: 'buy_distribution', label: 'Buy distribution / ads / outbound' },
    { value: 'domain_access', label: 'Buy domain access / compliance / partnerships' },
    { value: 'runway', label: 'Extend personal runway / keep optionality' },
  ],
  defensibilityLocus: [
    { value: 'tech_moat', label: 'Technical moat / proprietary systems' },
    { value: 'domain_data', label: 'Domain data / regulatory position' },
    { value: 'brand_network', label: 'Brand / network effects / community' },
    { value: 'speed_ops', label: 'Operational speed / process excellence' },
  ],
} as const;

/** Probe templates with {{variable}} interpolation. Rule engine selects a set of 5. */
export const mindsetProbeTemplates = {
  zero_income_resilience: {
    id: 'zero_income_resilience',
    theme: 'Zero-income resilience',
    prompt:
      'If this venture produced $0 income for 12 months, what specifically would keep you going — and what would make you stop?',
    always: true,
  },
  solution_first_bias: {
    id: 'solution_first_bias',
    theme: 'Solution-first bias',
    prompt:
      'You have strong {{superpower}} skills. Describe a recent time you started building before confirming a paying customer problem.',
  },
  architecture_over_customer: {
    id: 'architecture_over_customer',
    theme: 'Architecture-over-customer',
    prompt:
      'When tradeoffs appear, do you prefer refining architecture or talking to the next {{warm_network}} warm contacts? Why?',
  },
  n1_employer_bias: {
    id: 'n1_employer_bias',
    theme: 'N=1 employer bias',
    prompt:
      'Your domain tenure suggests deep context. How will you avoid designing only for your last employer’s constraints?',
  },
  corporate_vs_startup_speed: {
    id: 'corporate_vs_startup_speed',
    theme: 'Corporate vs startup speed',
    prompt:
      'Name one corporate habit you will deliberately drop in the next 30 days to move at startup speed.',
  },
  scope_compression: {
    id: 'scope_compression',
    theme: 'Scope compression',
    prompt:
      'You selected {{commitment}} commitment toward a {{venture_archetype}} path. What will you cut from the first 90 days to fit that capacity?',
  },
  gatekeeper_receptivity: {
    id: 'gatekeeper_receptivity',
    theme: 'Gatekeeper receptivity',
    prompt:
      'You chose {{pushback}} agent pushback. Describe how you want the workspace to block you when you try to skip a discovery gate.',
  },
  distribution_wedge: {
    id: 'distribution_wedge',
    theme: 'Distribution wedge',
    prompt:
      'With a warm network of {{warm_network}}, who are the first 5 people you will ask for introductions — and what ask will you make?',
  },
} as const;

export const mindsetArchetypeLabels = {
  tech_driven: 'Tech Pioneer',
  domain_driven: 'Domain Insider',
  gtm_driven: 'GTM Operator',
  trend_driven: 'Trend Surfer',
  mission_driven: 'Mission Builder',
} as const;

/** Guardrails attached from primary archetype (static CMS table). */
export const mindsetGuardrailMap: Record<
  keyof typeof mindsetArchetypeLabels,
  Array<{ id: string; label: string; bias: string }>
> = {
  tech_driven: [
    { id: 'LOCK_IDE_TAB', label: 'Lock Ideation until discovery transcripts exist', bias: 'Solution-first bias' },
    { id: 'HIGH_INTENT_GATE', label: 'Require high-intent customer proof before build', bias: 'Architecture-over-customer' },
  ],
  domain_driven: [
    {
      id: 'MANDATE_OUT_OF_NETWORK',
      label: 'Mandate out-of-network interviews',
      bias: 'N=1 employer bias',
    },
    { id: 'SPEED_CHECK', label: 'Weekly corporate-habit speed check', bias: 'Corporate vs startup speed' },
  ],
  gtm_driven: [
    { id: 'INTERVIEW_FLOOR', label: 'Raise interview floor before paid ads', bias: 'Channel addiction' },
    { id: 'WTP_GATE', label: 'Require willingness-to-pay evidence early', bias: 'Vanity funnel metrics' },
  ],
  trend_driven: [
    { id: 'HIGH_INTENT_GATE', label: 'Require high-intent proof vs hype narrative', bias: 'Wave chasing' },
    { id: 'LOCK_IDE_TAB', label: 'Defer ideation until problem interviews land', bias: 'Narrative over evidence' },
  ],
  mission_driven: [
    { id: 'WTP_GATE', label: 'Separate mission from monetization gates', bias: 'Mission-market mismatch' },
    { id: 'INTERVIEW_FLOOR', label: 'Interview floor before advocacy spend', bias: 'Audience assumption' },
  ],
};

export const capabilityFormCopy = {
  selfEvalTitle: 'Competency self-evaluation',
  selfEvalHelp: 'Rate yourself 1–5 in each domain. Verified scores combine self, resume signals, and framework priors.',
  ikigaiTitle: 'Venture Ikigai narratives',
  ikigaiHelp: 'Three short answers that ground passion and resilience — used in the diagnosis report.',
  saveDraftLabel: 'Save draft',
  continueDiagnosisLabel: 'Continue to diagnosis',
  lockLabel: 'Complete Capability & Passion',
  acknowledgeLabel: 'I acknowledge this capability report',
} as const;

export const capabilityCompetencies = [
  { id: 'tech', label: 'Technical build / AI systems' },
  { id: 'gtm', label: 'GTM / outbound / sales' },
  { id: 'domain', label: 'Domain expertise' },
  { id: 'product_ux', label: 'Product / UX' },
  { id: 'ops', label: 'Operations / delivery' },
  { id: 'capital', label: 'Capital / fundraising literacy' },
] as const;

export const capabilitySelfScoreOptions = [
  { value: '1', label: '1 — Novice' },
  { value: '2', label: '2 — Developing' },
  { value: '3', label: '3 — Competent' },
  { value: '4', label: '4 — Strong' },
  { value: '5', label: '5 — Expert' },
] as const;

export const capabilityIkigaiFields = [
  {
    id: 'zeroCapitalProblem',
    label: 'Zero-capital problem',
    help: 'What painful problem would you still chase with almost no budget?',
  },
  {
    id: 'zeroIncomeResilience',
    label: 'Zero-income resilience',
    help: 'What keeps you going if the venture pays $0 for a year?',
  },
  {
    id: 'effortlessWork',
    label: 'Effortless work',
    help: 'What work feels disproportionately easy or energizing for you?',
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

/** Gap → mitigation channel playbook (CMS). */
export const capabilityMitigationPlaybook: Record<
  string,
  { channel: string; action: string }
> = {
  tech: {
    channel: 'Technical Architect agent + contractor spike',
    action: 'Spike a thin vertical slice before expanding architecture.',
  },
  gtm: {
    channel: 'Agent SDR + warm outbound script',
    action: 'Run a 20-touch warm list before paid acquisition.',
  },
  domain: {
    channel: 'Domain advisor office hours',
    action: 'Book 5 out-of-network operator interviews this month.',
  },
  product_ux: {
    channel: 'Prototype critique loop',
    action: 'Ship a clickable prototype and run 5 usability sessions.',
  },
  ops: {
    channel: 'Ops checklist + weekly delivery ritual',
    action: 'Define a 90-day delivery cadence with explicit WIP limits.',
  },
  capital: {
    channel: 'Capital literacy pack',
    action: 'Complete a unit-econ worksheet before any fundraising narrative.',
  },
};

export const fmfFormCopy = {
  anchorsTitle: 'Domain anchors',
  anchorsHelp:
    'Only three new inputs. Scores inherit your Profile, Mindset, and Capability artifacts automatically.',
  saveDraftLabel: 'Save draft',
  continueDiagnosisLabel: 'Continue to diagnosis',
  lockLabel: 'Lock Phase 1',
  redRemediationTitle: 'Red light — Ideation blocked',
  redRemediationBody:
    'Your current domain shows Weak FMF or a Graveyard Trap quadrant. Revisit industry / buyer / value vector, or strengthen prior stages, before Ideation can unlock.',
  unlockedIdeationHint: 'Ideation is unlocked. Open the Ideation tab to continue.',
} as const;

export const fmfDomainOptions = {
  broadIndustry: [
    { value: 'b2b_saas', label: 'B2B SaaS / software' },
    { value: 'healthcare', label: 'Healthcare / life sciences' },
    { value: 'fintech', label: 'Fintech / financial services' },
    { value: 'commerce', label: 'Commerce / marketplace' },
    { value: 'climate', label: 'Climate / energy' },
    { value: 'other', label: 'Other industry' },
  ],
  buyerClass: [
    { value: 'smb', label: 'SMB / owner-operator' },
    { value: 'mid_market', label: 'Mid-market' },
    { value: 'enterprise', label: 'Enterprise' },
    { value: 'consumer', label: 'Consumer' },
    { value: 'developer', label: 'Developer / technical buyer' },
  ],
  primaryValueVector: [
    { value: 'cost_reduction', label: 'Cost reduction' },
    { value: 'revenue_growth', label: 'Revenue growth' },
    { value: 'risk_compliance', label: 'Risk / compliance' },
    { value: 'speed_automation', label: 'Speed / automation' },
    { value: 'experience', label: 'Customer experience' },
  ],
} as const;
