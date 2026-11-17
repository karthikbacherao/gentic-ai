export type FounderArchetype = 'technical' | 'domain' | 'growth' | 'serial' | 'unknown';

const PUSHBACK: Record<Exclude<FounderArchetype, 'unknown'>, string> = {
  technical: 'Block premature infra — force 1 core UI/API loop before platform work.',
  domain: 'Block legacy parity — ship 1 department workflow, not full ERP coverage.',
  growth: 'Block gamification / referral loops — protect activation of the core wedge.',
  serial: 'Block SAML SSO / admin hierarchies — defer until a signed redline demands it.',
};

export function personaGuardrailsFor(archetype: FounderArchetype): string[] {
  if (archetype === 'unknown') return [];
  return [PUSHBACK[archetype]];
}
