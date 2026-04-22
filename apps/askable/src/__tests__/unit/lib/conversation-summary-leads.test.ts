/**
 * Unit tests for AS-WS-2-8: live leads (storeLiveLeadData, getLiveLeadsByAgentId).
 * Mocks Redis to verify key format and response shape.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getLiveLeadsByAgentId,
  storeLiveLeadData,
  type LiveLeadEntry,
} from '@/lib/conversation-summary';

const mockSet = vi.fn();
const mockScan = vi.fn();
const mockMget = vi.fn();

vi.mock('@/lib/redis', () => ({
  default: {
    set: (...args: unknown[]) => mockSet(...args),
    scan: (...args: unknown[]) => mockScan(...args),
    mget: (...args: unknown[]) => mockMget(...args),
  },
}));

describe('conversation-summary live leads (AS-WS-2-8)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('storeLiveLeadData', () => {
    it('calls redis.set with correct key and TTL', async () => {
      mockSet.mockResolvedValue(undefined);
      await storeLiveLeadData('agent-1', 'sess-1', {
        name: 'Jane',
        email: 'jane@example.com',
      });
      expect(mockSet).toHaveBeenCalledTimes(1);
      const [key, value, mode, ttl] = mockSet.mock.calls[0];
      expect(key).toBe('conversation:live:agent:agent-1:sess-1');
      expect(JSON.parse(value as string)).toEqual({
        sessionId: 'sess-1',
        collectedData: { name: 'Jane', email: 'jane@example.com' },
        timestamp: expect.any(Number),
      });
      expect(mode).toBe('EX');
      expect(ttl).toBe(3600);
    });

    it('does not call redis when agentId is empty', async () => {
      await storeLiveLeadData('', 'sess-1', { name: 'X' });
      expect(mockSet).not.toHaveBeenCalled();
    });

    it('does not call redis when sessionId is empty', async () => {
      await storeLiveLeadData('agent-1', '', { name: 'X' });
      expect(mockSet).not.toHaveBeenCalled();
    });

    it('trims agentId and sessionId', async () => {
      mockSet.mockResolvedValue(undefined);
      await storeLiveLeadData('  agent-1  ', '  sess-1  ', {});
      expect(mockSet).toHaveBeenCalledWith(
        'conversation:live:agent:agent-1:sess-1',
        expect.any(String),
        'EX',
        3600
      );
    });
  });

  describe('getLiveLeadsByAgentId', () => {
    it('returns empty array when agentId is empty', async () => {
      const result = await getLiveLeadsByAgentId('');
      expect(result).toEqual([]);
      expect(mockScan).not.toHaveBeenCalled();
    });

    it('returns empty array when no keys match', async () => {
      mockScan.mockResolvedValue(['0', []]);
      const result = await getLiveLeadsByAgentId('agent-1');
      expect(result).toEqual([]);
      expect(mockScan).toHaveBeenCalledWith(
        '0',
        'MATCH',
        'conversation:live:agent:agent-1:*',
        'COUNT',
        50
      );
    });

    it('returns live leads sorted by timestamp descending', async () => {
      const keys = ['conversation:live:agent:agent-1:s1', 'conversation:live:agent:agent-1:s2'];
      mockScan.mockImplementation(async () => ['0', keys] as [string, string[]]);
      mockMget.mockImplementation(async () => [
        JSON.stringify({
          sessionId: 's1',
          collectedData: { name: 'Alice', email: 'a@x.com' },
          timestamp: 1000,
        }),
        JSON.stringify({
          sessionId: 's2',
          collectedData: { name: 'Bob', email: 'b@x.com' },
          timestamp: 2000,
        }),
      ] as (string | null)[]);
      const result = await getLiveLeadsByAgentId('agent-1', 30);
      expect(result).toHaveLength(2);
      expect(result[0].sessionId).toBe('s2');
      expect(result[0].collectedData).toEqual({ name: 'Bob', email: 'b@x.com' });
      expect(result[0]._live).toBe(true);
      expect(result[1].sessionId).toBe('s1');
      expect(result[1].collectedData).toEqual({ name: 'Alice', email: 'a@x.com' });
    });

    it('skips invalid JSON and entries without sessionId', async () => {
      mockScan.mockImplementation(async () => ['0', ['k1', 'k2', 'k3']] as [string, string[]]);
      mockMget.mockImplementation(async () => [
        JSON.stringify({ sessionId: 's1', collectedData: {}, timestamp: 1 }),
        'not-json',
        JSON.stringify({ collectedData: {}, timestamp: 2 }), // no sessionId
      ] as (string | null)[]);
      const result = await getLiveLeadsByAgentId('agent-1');
      expect(result).toHaveLength(1);
      expect(result[0].sessionId).toBe('s1');
    });
  });
});
