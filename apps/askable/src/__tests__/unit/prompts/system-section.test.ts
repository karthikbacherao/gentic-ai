/**
 * Unit tests for the hierarchical system section builder.
 * Runs a few different AgentPromptContext configs and outputs the full
 * system prompt for each so you can inspect the composed result.
 */

import { describe, it, expect } from 'vitest';
import { buildSystemSection } from '@/prompts/builder';
import type { AgentPromptContext } from '@/prompts/system/types';

const CONFIGS: { name: string; context: AgentPromptContext }[] = [
  {
    name: 'default (no role/industry/values)',
    context: {},
  },
  {
    name: 'customer_support + website',
    context: {
      role: 'customer_support',
      agentType: 'website',
    },
  },
  {
    name: 'sales + phone_call + BFSI + banking',
    context: {
      role: 'sales',
      agentType: 'phone_call',
      industry: 'bfsi',
      category: 'banking',
    },
  },
  {
    name: 'customer_support + indian_real_estate + residential',
    context: {
      role: 'customer_support',
      industry: 'indian_real_estate',
      category: 'residential',
    },
  },
  {
    name: 'sales + e_commerce + south_indian + proactivity + goal_oriented',
    context: {
      role: 'sales',
      agentType: 'website',
      industry: 'e_commerce',
      valueSettings: ['south_indian', 'proactivity', 'goal_oriented'],
    },
  },
  {
    name: 'customer_support + travel_and_tourism + hospitality + flexibility',
    context: {
      role: 'customer_support',
      industry: 'travel_and_tourism',
      category: 'hospitality',
      valueSettings: ['flexibility'],
    },
  },
];

const COMPLIANCE_CONFIGS: { name: string; context: AgentPromptContext }[] = [
  {
    name: 'sales + BFSI + compliance (DPDP + SEBI + SOC2)',
    context: {
      role: 'sales',
      agentType: 'phone_call',
      industry: 'bfsi',
      category: 'banking',
      complianceEnabled: true,
      enabledComplianceStandards: [
        'COMPLIANCE_STANDARD_DPDP_2023',
        'COMPLIANCE_STANDARD_SEBI',
        'COMPLIANCE_STANDARD_SOC2_TYPE_II',
      ],
    },
  },
  {
    name: 'customer_support + indian_real_estate + compliance (RERA only)',
    context: {
      role: 'customer_support',
      industry: 'indian_real_estate',
      category: 'residential',
      complianceEnabled: true,
      enabledComplianceStandards: ['COMPLIANCE_STANDARD_RERA'],
    },
  },
];

const REQUIRED_SECTION_HEADERS = [
  '[SYSTEM_PRINCIPLES]',
  '[VOICE_AGENT_GUIDELINES]',
  '[TOOL_CALL_BEHAVIORS]',
  '[AGENT_VALUES]',
  '[GUARDRAILS]',
];

describe('buildSystemSection', () => {
  it('produces a non-empty string for every config', () => {
    for (const { name, context } of CONFIGS) {
      const out = buildSystemSection(context);
      expect(out.length, `config: ${name}`).toBeGreaterThan(100);
      expect(out.trim(), `config: ${name}`).toBeTruthy();
    }
  });

  it('includes all required section headers in every config', () => {
    for (const { name, context } of CONFIGS) {
      const out = buildSystemSection(context);
      for (const header of REQUIRED_SECTION_HEADERS) {
        expect(out, `config "${name}" should contain ${header}`).toContain(
          header,
        );
      }
    }
  });

  it('adds Compliance section only when complianceEnabled is true', () => {
    for (const { name, context } of CONFIGS) {
      const out = buildSystemSection(context);
      expect(
        out.includes('[COMPLIANCE]'),
        `config "${name}" should not include COMPLIANCE by default`,
      ).toBe(false);
    }

    for (const { name, context } of COMPLIANCE_CONFIGS) {
      const out = buildSystemSection(context);
      expect(
        out,
        `config "${name}" should include [COMPLIANCE] header`,
      ).toContain('[COMPLIANCE]');
      expect(
        out,
        `config "${name}" should include global compliance principles`,
      ).toContain('[GLOBAL_COMPLIANCE_PRINCIPLES]');
    }
  });

  it('filters compliance standards by enabledComplianceStandards when provided', () => {
    const { name, context } = COMPLIANCE_CONFIGS[0];
    const out = buildSystemSection(context);

    expect(
      out,
      `config "${name}" should include DPDP compliance standard`,
    ).toContain('[COMPLIANCE_STANDARD_DPDP_2023]');

    expect(
      out,
      `config "${name}" should include SEBI compliance standard`,
    ).toContain('[COMPLIANCE_STANDARD_SEBI]');

    expect(
      out,
      `config "${name}" should include SOC2 compliance standard`,
    ).toContain('[COMPLIANCE_STANDARD_SOC2_TYPE_II]');

    // A standard not listed in enabledComplianceStandards should be absent
    expect(
      out.includes('[COMPLIANCE_STANDARD_RERA]'),
    ).toBe(false);
  });

  it('outputs full system prompt for each config (inspect in test run)', () => {
    for (const { name, context } of [...CONFIGS, ...COMPLIANCE_CONFIGS]) {
      const fullPrompt = buildSystemSection(context);
      // Log so "npm run test:unit -- src/__tests__/unit/prompts/system-section.test.ts" shows output
      console.log('\n' + '='.repeat(80));
      console.log(`CONFIG: ${name}`);
      console.log('CONTEXT:', JSON.stringify(context, null, 2));
      console.log('='.repeat(80));
      console.log(fullPrompt);
      console.log('\n');
      expect(fullPrompt).toBeTruthy();
    }
  });
});
