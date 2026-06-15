/**
 * Wave 1 — User Section assembly with real @repo/lib builders (no external I/O).
 *
 * Exercises P1X-6a/c/d path using fixture mem + KG inputs through buildUserSection.
 */
import { describe, expect, it } from 'vitest';
import { buildUserSection } from '@repo/lib/gentic/user-section';

describe('Wave 1 user section assembly (integration)', () => {
  it('assembles tenant, mem, and KG blocks within token budget', () => {
    const result = buildUserSection(
      {
        tenant: {
          tenantId: 'tenant-wave1',
          agentId: 'agent-wave1',
          agentConfig: {
            businessContext: 'Acme Corp sells eco-friendly travel gear.',
            languageInstructions: 'Respond in clear Indian English.',
          },
        },
        realtime: {
          now: new Date('2026-06-11T09:00:00.000Z'),
        },
        context: {
          longTerm: {
            userId: 'visitor-1',
            tenantId: 'tenant-wave1',
            userSummary: 'Repeat visitor interested in backpacks.',
            conversationSummaries: [
              { conversationId: 'c-prev', summary: 'Asked about warranty last week.' },
            ],
            stableFacts: [{ id: 'f1', text: 'Locale: IN', importance: 'medium' }],
          },
          shortTerm: {
            sessionId: 'sess-wave1',
            sessionNotes: [
              { id: 'n1', text: 'Wants waterproof options', updatedAt: '2026-06-11T09:00:00.000Z' },
            ],
          },
          agentKnowledge: {
            tenantId: 'tenant-wave1',
            agentId: 'agent-wave1',
            regions: [
              {
                regionId: 'products',
                title: 'Backpack line',
                content: 'Trail Pro 45L — waterproof shell, 2-year warranty.',
              },
            ],
          },
        },
        industryRealtimeConfig: { enabled: false },
      },
      {
        sizing: { totalTokenBudget: 4000 },
        logContext: {
          tenantId: 'tenant-wave1',
          agentId: 'agent-wave1',
          sessionId: 'sess-wave1',
          userId: 'visitor-1',
        },
      },
    );

    expect(result.text).toContain('[USER_SECTION]');
    expect(result.text).toContain('Acme Corp');
    expect(result.text).toContain('Trail Pro 45L');
    expect(result.text).toContain('Repeat visitor');
    expect(result.estimatedTokens).toBeGreaterThan(0);
    expect(result.estimatedTokens).toBeLessThanOrEqual(4000);
    expect(result.warnings.length).toBe(0);
  });
});
