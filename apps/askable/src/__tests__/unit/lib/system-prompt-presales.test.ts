/**
 * Unit tests for AS-WS-2-9: buildFullSystemPrompt with PreSales config.
 * Verifies [PRESALES] and [PRESALES_CONTEXT] blocks.
 */

import { describe, it, expect } from 'vitest';
import { buildFullSystemPrompt } from '@/lib/utils/system-prompt';

describe('buildFullSystemPrompt with preSalesConfig (AS-WS-2-9)', () => {
  it('includes [PRESALES] when preSalesConfig has outcomes', () => {
    const prompt = buildFullSystemPrompt(
      'You are a pre-sales assistant.',
      'en',
      undefined,
      undefined,
      { outcomes: ['schedule_call', 'transfer_to_agent'] }
    );
    expect(prompt).toContain('[PRESALES]');
    expect(prompt).toContain('pre-sales agent');
    expect(prompt).toContain('Sales Qualified Lead');
    expect(prompt).toContain('schedule_call');
    expect(prompt).toContain('transfer_to_agent');
    expect(prompt).toContain('request_sales_callback');
  });

  it('includes workflow steps when preSalesConfig.workflows is provided', () => {
    const prompt = buildFullSystemPrompt(
      'You are a pre-sales assistant.',
      'en',
      undefined,
      undefined,
      {
        outcomes: ['transfer_to_agent'],
        workflows: [
          { name: 'Discovery', type: 'questions', questions: ['What is your timeline?'], guidelines: 'Ask naturally.' },
        ],
      }
    );
    expect(prompt).toContain('[PRESALES]');
    expect(prompt).toContain('Pre-sales workflow steps');
    expect(prompt).toContain('Discovery');
    expect(prompt).toContain('questions');
    expect(prompt).toContain('What is your timeline?');
    expect(prompt).toContain('Ask naturally.');
  });

  it('includes [PRESALES_CONTEXT] when presalesContext is provided', () => {
    const prompt = buildFullSystemPrompt(
      'You are a pre-sales assistant.',
      'en',
      undefined,
      undefined,
      { outcomes: ['schedule_call'] },
      'Lead: John, Company: Acme, Stage: SQL, Notes: Interested in enterprise plan.'
    );
    expect(prompt).toContain('[PRESALES_CONTEXT]');
    expect(prompt).toContain('John');
    expect(prompt).toContain('Acme');
    expect(prompt).toContain('SQL');
  });

  it('does not include [PRESALES] when preSalesConfig is null', () => {
    const prompt = buildFullSystemPrompt('Hello.', 'en', undefined, undefined, null);
    expect(prompt).not.toContain('[PRESALES]');
  });

  it('does not include [PRESALES] when outcomes is empty', () => {
    const prompt = buildFullSystemPrompt('Hello.', 'en', undefined, undefined, { outcomes: [] });
    expect(prompt).not.toContain('[PRESALES]');
  });
});
