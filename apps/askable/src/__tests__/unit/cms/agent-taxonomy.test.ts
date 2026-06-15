/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 */

import { describe, expect, it } from 'vitest';
import {
  AGENT_CHANNEL_TYPES,
  AGENT_IDENTITY_FIELD_COPY,
  AGENT_ROLES,
  INDUSTRY_UX_FIELDS,
  ROLE_PANEL_COPY,
  ROLE_UX_FIELDS,
} from '@/cms/agent-taxonomy';

const FORBIDDEN_OPERATOR_UI_KEYS = [
  'systemPrompt',
  'systemSection',
  'userSection',
  'compiledPrompt',
  'internalPrompt',
];

function collectStrings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
    return out;
  }
  if (value && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (FORBIDDEN_OPERATOR_UI_KEYS.includes(key)) {
        out.push(`__forbidden_key__:${key}`);
      }
      collectStrings(nested, out);
    }
  }
  return out;
}

describe('agent-taxonomy (P1X-2c–d)', () => {
  it('defines sales and customer_support roles', () => {
    const ids = AGENT_ROLES.map((r) => r.id);
    expect(ids).toContain('sales');
    expect(ids).toContain('customer_support');
  });

  it('provides usageExplanation on role panels and UX fields', () => {
    for (const role of ['sales', 'customer_support'] as const) {
      expect(ROLE_PANEL_COPY[role].usageExplanation.length).toBeGreaterThan(20);
      for (const field of ROLE_UX_FIELDS[role]) {
        expect(field.usageExplanation?.length ?? 0).toBeGreaterThan(10);
      }
    }
  });

  it('provides usageExplanation on agent identity and channel copy', () => {
    for (const field of Object.values(AGENT_IDENTITY_FIELD_COPY)) {
      expect(field.usageExplanation.length).toBeGreaterThan(10);
    }
    for (const channel of AGENT_CHANNEL_TYPES) {
      expect(channel.usageExplanation.length).toBeGreaterThan(10);
    }
  });

  it('does not expose internal prompt field names in operator taxonomy copy', () => {
    const corpus = collectStrings({
      ROLE_PANEL_COPY,
      ROLE_UX_FIELDS,
      INDUSTRY_UX_FIELDS,
      AGENT_IDENTITY_FIELD_COPY,
      AGENT_CHANNEL_TYPES,
    }).join('\n');

    expect(corpus).not.toMatch(/\[SYSTEM_SECTION\]/i);
    expect(corpus).not.toMatch(/\[USER_SECTION\]/i);
    expect(corpus).not.toContain('__forbidden_key__:systemPrompt');
    expect(corpus.toLowerCase()).not.toContain('render system section');
  });
});
