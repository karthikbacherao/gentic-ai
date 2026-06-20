import { describe, expect, it } from 'vitest';
import {
  buildInstantSearchResults,
  mapResourceToInstantSearch,
} from '@/lib/gentic/search/instant-search';

describe('instant search merge', () => {
  it('maps tenant resources with icons and short descriptions', () => {
    const mapped = mapResourceToInstantSearch({
      id: 'agent-1',
      kind: 'agent',
      name: 'Support Bot',
      shortDescription: 'Answers product questions',
      href: '/agents/agent-1',
    });

    expect(mapped.icon).toBe('chat');
    expect(mapped.shortDescription).toBe('Answers product questions');
  });

  it('combines page and resource results', () => {
    const results = buildInstantSearchResults('workflow', [
      {
        id: 'wf-1',
        kind: 'workflow',
        name: 'lead-followup',
        shortDescription: 'When a new customer is created on CRM',
        href: '/workflows',
      },
    ]);

    expect(results.some((row) => row.kind === 'page')).toBe(true);
    expect(results.some((row) => row.kind === 'workflow')).toBe(true);
  });
});
