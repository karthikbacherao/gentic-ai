/**
 * Unit tests for AS-WS-2-8: buildFullSystemPrompt with LeadsQual config.
 * Verifies [LEADS_QUAL] block is present with qualifying questions and guidelines.
 */

import { describe, it, expect } from 'vitest';
import { buildFullSystemPrompt } from '@/lib/utils/system-prompt';

describe('buildFullSystemPrompt with leadsQualConfig (AS-WS-2-8)', () => {
  it('includes [LEADS_QUAL] when leadsQualConfig has qualifyingQuestions', () => {
    const prompt = buildFullSystemPrompt(
      'You are a sales assistant.',
      'en',
      undefined,
      {
        qualifyingQuestions: ['What is your budget?', 'When do you plan to buy?'],
        minAnswers: 2,
        guidelines: 'Mark as MQL when both questions are answered positively.',
      }
    );
    expect(prompt).toContain('[LEADS_QUAL]');
    expect(prompt).toContain('Qualifying questions you MUST ask');
    expect(prompt).toContain('What is your budget?');
    expect(prompt).toContain('When do you plan to buy?');
    expect(prompt).toContain('at least 2 answer(s)');
    expect(prompt).toContain('Mark as MQL when both questions are answered positively.');
    expect(prompt).toContain('send_collected_data');
    expect(prompt).toContain('IN THAT SAME RESPONSE');
  });

  it('includes [LEADS_QUAL] when only guidelines are provided', () => {
    const prompt = buildFullSystemPrompt(
      'You are a lead qualifier.',
      'en-US',
      undefined,
      { guidelines: 'Qualify when the lead shows buying intent.' }
    );
    expect(prompt).toContain('[LEADS_QUAL]');
    expect(prompt).toContain('When to consider the lead qualified (MQL):');
    expect(prompt).toContain('Qualify when the lead shows buying intent.');
  });

  it('does not include [LEADS_QUAL] when leadsQualConfig is null', () => {
    const prompt = buildFullSystemPrompt('Hello.', 'en', undefined, null);
    expect(prompt).not.toContain('[LEADS_QUAL]');
  });

  it('does not include [LEADS_QUAL] when leadsQualConfig is undefined', () => {
    const prompt = buildFullSystemPrompt('Hello.', 'en', undefined, undefined);
    expect(prompt).not.toContain('[LEADS_QUAL]');
  });

  it('does not include [LEADS_QUAL] when qualifyingQuestions is empty and no guidelines', () => {
    const prompt = buildFullSystemPrompt(
      'Hello.',
      'en',
      undefined,
      { qualifyingQuestions: [], guidelines: '' }
    );
    // Empty array and empty string: (length || guidelines) is falsy, so block is not added
    expect(prompt).not.toContain('[LEADS_QUAL]');
  });

  it('uses default minAnswers (all questions) when minAnswers not provided', () => {
    const prompt = buildFullSystemPrompt(
      'Agent.',
      'en',
      undefined,
      { qualifyingQuestions: ['Q1', 'Q2', 'Q3'] }
    );
    expect(prompt).toContain('at least 3 answer(s)');
  });

  it('CRITICAL instruction to call send_collected_data in same response is present', () => {
    const prompt = buildFullSystemPrompt(
      'Agent.',
      'en',
      undefined,
      { qualifyingQuestions: ['Email?'], guidelines: 'Qualify when email given.' }
    );
    expect(prompt).toContain('CRITICAL');
    expect(prompt).toContain('send_collected_data');
    expect(prompt).toMatch(/same response|IN THAT SAME RESPONSE/i);
    expect(prompt).toContain('Do NOT open by asking for email or phone');
    expect(prompt).toContain('Contact details are optional');
  });
});