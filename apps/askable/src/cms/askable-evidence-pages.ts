export const askableEvidencePages = {
  trustSecuritySafety: {
    overline: 'Trust, Security and Safety',
    title: 'Trust, security, and safety are core platform priorities',
    subtitle:
      'Askable by Gentic AI is designed for high-stakes conversational workflows with privacy-aware controls, responsible AI guardrails, and startup-speed roadmap transparency.',
    pillars: [
      {
        title: 'Security-first architecture',
        description:
          'Secure-by-design controls for voice and data workflows, with explicit governance pathways for enterprise evaluation.',
      },
      {
        title: 'Responsible AI operations',
        description:
          'Human-in-the-loop escalation, behavior boundaries, and workflow-level guardrails for safe production usage.',
      },
      {
        title: 'Privacy-centric handling',
        description:
          'Clear data handling posture, roadmap-oriented commitments, and support for region-aware deployment expectations.',
      },
    ],
    ctaLabel: 'Contact us for roadmap details',
    ctaHref: '/contact',
  },
  methodology: {
    overline: 'Methodology and Benchmarks',
    title: 'How Askable models ROI, latency, and workflow impact',
    subtitle:
      'This page explains directional methodology used across pricing and industry narratives so teams can evaluate assumptions with clarity.',
    sections: [
      {
        title: 'ROI modeling approach',
        body:
          'Savings are modeled using call volume, average handle time, hourly cost, and automation capture assumptions. Results are directional planning estimates, not financial guarantees.',
      },
      {
        title: 'Latency interpretation',
        body:
          'Latency metrics are discussed as operational indicators for conversational quality. Real-world performance depends on channel conditions, workflow complexity, and integration paths.',
      },
      {
        title: 'Industry benchmark caveats',
        body:
          'Industry outcome references are benchmark-oriented and should be validated against each team’s funnel, compliance requirements, and escalation policies.',
      },
    ],
    ctaLabel: 'Run pricing estimator',
    ctaHref: '/pricing',
  },
} as const;

