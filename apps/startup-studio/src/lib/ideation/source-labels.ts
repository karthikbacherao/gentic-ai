import type { ProblemIdea } from '@/lib/ideation/artifacts/backlog-schema';

/** Founder-facing labels for backlog source provenance (distinguish field bias vs market signal). */
export const PROBLEM_SOURCE_LABELS: Record<ProblemIdea['sources'][number], string> = {
  founder_field_audit: 'Founder Field Log',
  founder_peer_interview: 'Founder Peer Interview',
  founder_freeform: 'Founder Freeform',
  probe_answer: 'Kickstart Probe',
  g2_capterra: 'Agent G2/Capterra Scrape',
  reddit_forum: 'Reddit Pain Cluster',
  regulatory_monitor: 'Regulatory Monitor',
  custom_research: 'Custom Research',
  agent_synthesis: 'Agent Research Synthesis',
};

export function formatProblemSources(sources: ProblemIdea['sources']): string {
  return sources.map((source) => PROBLEM_SOURCE_LABELS[source] || source).join(' · ');
}

export function primarySourceLabel(sources: ProblemIdea['sources']): string {
  const first = sources[0];
  return first ? PROBLEM_SOURCE_LABELS[first] || first : 'Unknown source';
}
