/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module askable/user-section/report-system-sizing.test
 *
 * Unit tests for system prompt sizing reports.
 */

import { describe, expect, it } from 'vitest';
import { reportSystemPromptSizing } from '@/prompts/report-system-sizing';

describe('reportSystemPromptSizing', () => {
  it('returns sizing for default system prompt without throwing', () => {
    const report = reportSystemPromptSizing({});
    expect(report.systemBody.estimatedTokens).toBeGreaterThan(0);
    expect(report.guardrails.estimatedTokens).toBeGreaterThan(0);
    expect(report.combinedEstimatedTokens).toBe(
      report.systemBody.estimatedTokens + report.guardrails.estimatedTokens,
    );
  });

  it('does not mutate or replace prompt content', () => {
    const report = reportSystemPromptSizing({ role: 'customer_support', agentType: 'website' });
    expect(report.systemBody.text).toContain('[SYSTEM_PRINCIPLES]');
    expect(report.guardrails.text).toContain('[GUARDRAILS]');
  });
});
