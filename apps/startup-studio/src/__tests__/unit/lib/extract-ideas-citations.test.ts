import { describe, expect, it } from 'vitest';
import {
  citationsFromExtractJson,
  ideasFromExtractedJson,
  parseExtractedIdeasJson,
} from '@/lib/ideation/research/extract-ideas-llm';

describe('extract ideas structured citations', () => {
  it('parses citations from extract JSON and prefers them over provisional regex URLs', () => {
    const json = parseExtractedIdeasJson(
      JSON.stringify({
        citations: [
          {
            title: 'MCA company counts',
            institution: 'Ministry of Corporate Affairs',
            url: 'https://www.mca.gov.in/example',
          },
        ],
        opportunities: [
          {
            title: 'GST reconciliation pain',
            painSummary: 'Finance teams reconcile GST filings weekly in spreadsheets.',
            sourceUrls: ['https://www.mca.gov.in/example', 'https://invented.example/fake'],
          },
        ],
      }),
    );

    const citations = citationsFromExtractJson(json, [
      { url: 'https://provisional.example/from-regex', note: 'provisional_markdown_regex' },
    ]);

    expect(citations.some((c) => c.url === 'https://www.mca.gov.in/example' && c.fromExtract)).toBe(
      true,
    );
    expect(citations.some((c) => c.url === 'https://provisional.example/from-regex')).toBe(false);

    const ideas = ideasFromExtractedJson(json, citations.map((c) => c.url!).filter(Boolean));
    expect(ideas[0]?.title).toMatch(/GST/i);
    expect(ideas[0]?.evidenceRefs).toContain('https://www.mca.gov.in/example');
  });

  it('falls back to provisional citations when extract citations are empty', () => {
    const citations = citationsFromExtractJson(
      { citations: [], opportunities: [] },
      [{ url: 'https://fallback.example/a', title: 'Fallback' }],
    );
    expect(citations).toEqual([
      { url: 'https://fallback.example/a', title: 'Fallback', fromExtract: false },
    ]);
  });
});
