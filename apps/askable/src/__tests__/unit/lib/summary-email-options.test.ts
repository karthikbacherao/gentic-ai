/**
 * Unit tests for AS-WS-2-12: summary email options (to/BCC resolution).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getAskableAdminEmails,
  getSummaryEmailOptions,
} from '@/lib/summary-email-options';
import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';

vi.mock('@/lib/db/agentConfig', () => ({
  getAgentConfigBySiteId: vi.fn(),
}));

const mockGetAgentConfigBySiteId = vi.mocked(getAgentConfigBySiteId);

const envVars = [
  'ADMIN_EMAILS',
  'CALL_SUMMARY_EMAIL',
  'WEBSITE_CONVERSATION_EMAIL',
  'ASKABLE_SUMMARY_BCC_EMAILS',
] as const;

let savedEnv: Record<string, string | undefined> = {};

function setEnv(key: string, value: string) {
  savedEnv[key] = process.env[key];
  process.env[key] = value;
}

function clearEnv(key: string) {
  savedEnv[key] = process.env[key];
  delete process.env[key];
}

function restoreEnv() {
  for (const key of Object.keys(savedEnv)) {
    if (savedEnv[key] !== undefined) {
      process.env[key] = savedEnv[key];
    } else {
      delete process.env[key];
    }
  }
  savedEnv = {};
}

describe('summary-email-options (AS-WS-2-12)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    envVars.forEach((k) => clearEnv(k));
  });

  afterEach(() => {
    restoreEnv();
  });

  describe('getAskableAdminEmails', () => {
    it('returns ADMIN_EMAILS when set', () => {
      setEnv('ADMIN_EMAILS', 'a@x.com,b@x.com');
      expect(getAskableAdminEmails()).toBe('a@x.com,b@x.com');
    });

    it('returns CALL_SUMMARY_EMAIL when ADMIN_EMAILS not set', () => {
      setEnv('CALL_SUMMARY_EMAIL', 'call@x.com');
      expect(getAskableAdminEmails()).toBe('call@x.com');
    });

    it('returns WEBSITE_CONVERSATION_EMAIL when others not set', () => {
      setEnv('WEBSITE_CONVERSATION_EMAIL', 'web@x.com');
      expect(getAskableAdminEmails()).toBe('web@x.com');
    });

    it('prefers ADMIN_EMAILS over others', () => {
      setEnv('ADMIN_EMAILS', 'admin@x.com');
      setEnv('CALL_SUMMARY_EMAIL', 'call@x.com');
      expect(getAskableAdminEmails()).toBe('admin@x.com');
    });

    it('returns empty string when no env set', () => {
      expect(getAskableAdminEmails()).toBe('');
    });

    it('trims whitespace', () => {
      setEnv('ADMIN_EMAILS', '  a@x.com  ');
      expect(getAskableAdminEmails()).toBe('a@x.com');
    });
  });

  describe('getSummaryEmailOptions', () => {
    it('returns null when no agentId and no admin env', async () => {
      const result = await getSummaryEmailOptions(null);
      expect(result).toBeNull();
    });

    it('returns to (and bcc when same env) from env when no agentId but admin env set', async () => {
      setEnv('ADMIN_EMAILS', 'admin@x.com');
      const result = await getSummaryEmailOptions(undefined);
      expect(result).toEqual({ to: 'admin@x.com', bcc: 'admin@x.com' });
    });

    it('returns to and bcc from env fallback when BCC env set', async () => {
      setEnv('ADMIN_EMAILS', 'admin@x.com');
      setEnv('ASKABLE_SUMMARY_BCC_EMAILS', 'bcc@x.com');
      mockGetAgentConfigBySiteId.mockResolvedValue(null);
      const result = await getSummaryEmailOptions('some-agent');
      expect(result).toEqual({ to: 'admin@x.com', bcc: 'bcc@x.com' });
    });

    it('returns agent recipients and bcc when agent has summaryEmailRecipients', async () => {
      setEnv('ASKABLE_SUMMARY_BCC_EMAILS', 'askable@x.com');
      mockGetAgentConfigBySiteId.mockResolvedValue({
        systemPrompt: 'Hi',
        tenantId: 't',
        userId: 'u',
        summaryEmailRecipients: 'agent@x.com,other@x.com',
      } as any);
      const result = await getSummaryEmailOptions('agent-1');
      expect(result).toEqual({
        to: 'agent@x.com,other@x.com',
        bcc: 'askable@x.com',
      });
    });

    it('returns agent recipients and bcc from ADMIN_EMAILS when ASKABLE_SUMMARY_BCC_EMAILS not set', async () => {
      setEnv('ADMIN_EMAILS', 'admin@x.com');
      mockGetAgentConfigBySiteId.mockResolvedValue({
        systemPrompt: 'Hi',
        tenantId: 't',
        userId: 'u',
        summaryEmailRecipients: 'agent@x.com',
      } as any);
      const result = await getSummaryEmailOptions('agent-1');
      expect(result).toEqual({ to: 'agent@x.com', bcc: 'admin@x.com' });
    });

    it('returns agent recipients without bcc when no BCC env set', async () => {
      mockGetAgentConfigBySiteId.mockResolvedValue({
        systemPrompt: 'Hi',
        tenantId: 't',
        userId: 'u',
        summaryEmailRecipients: 'agent@x.com',
      } as any);
      const result = await getSummaryEmailOptions('agent-1');
      expect(result).toEqual({ to: 'agent@x.com', bcc: undefined });
    });

    it('falls back to env when agent has no summaryEmailRecipients', async () => {
      setEnv('ADMIN_EMAILS', 'admin@x.com');
      setEnv('ASKABLE_SUMMARY_BCC_EMAILS', 'bcc@x.com');
      mockGetAgentConfigBySiteId.mockResolvedValue({
        systemPrompt: 'Hi',
        tenantId: 't',
        userId: 'u',
      } as any);
      const result = await getSummaryEmailOptions('agent-1');
      expect(result).toEqual({ to: 'admin@x.com', bcc: 'bcc@x.com' });
    });

    it('falls back to env when agent not found', async () => {
      setEnv('ADMIN_EMAILS', 'admin@x.com');
      mockGetAgentConfigBySiteId.mockResolvedValue(null);
      const result = await getSummaryEmailOptions('missing-agent');
      expect(result).toEqual({ to: 'admin@x.com', bcc: 'admin@x.com' });
    });
  });
});
