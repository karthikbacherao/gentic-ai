/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module mem/session-init-query.test
 */

import { describe, expect, it } from 'vitest';
import {
  MemService,
  PermissiveMemPolicyGuard,
  StubMemSpaceResolver,
  mintMemNode,
  runMemSessionInitQuery,
} from './index';
import { InMemoryMemRepository } from './memory-repository';

const TENANT = 'tenant-mem-init';
const USER = 'user-1';
const SESSION = 'session-abc';

function memService(repo = new InMemoryMemRepository()) {
  return new MemService({
    repo,
    policy: new PermissiveMemPolicyGuard(),
    spaces: new StubMemSpaceResolver(),
  });
}

describe('runMemSessionInitQuery', () => {
  it('maps preferences and conversation summaries to long-term blocks', async () => {
    const repo = new InMemoryMemRepository();
    await repo.upsertNode(
      mintMemNode(TENANT, {
        userId: USER,
        spaceName: 'profile:preferences',
        nodeType: 'preference',
        content: { text: 'Prefers email follow-ups.' },
      }),
    );
    await repo.upsertNode(
      mintMemNode(TENANT, {
        userId: USER,
        spaceName: 'conversation:summary',
        nodeType: 'conversation_summary',
        content: { summary: 'Discussed pricing last week.' },
        source: { type: 'conversation', refId: 'conv-1', provenance: [] },
      }),
    );

    const result = await runMemSessionInitQuery(
      memService(repo),
      { tenantId: TENANT, actorType: 'external_api', scopes: ['mem:*'] },
      { userId: USER, maxTokens: 1200 },
    );

    expect(result.queryProfile).toBe('session_init');
    expect(result.longTerm.stableFacts.some((f) => f.text.includes('email'))).toBe(true);
    expect(result.longTerm.conversationSummaries).toHaveLength(1);
    expect(result.planJson.spacesQueried).toContain('profile:preferences');
  });

  it('returns conversation summaries stored in conversation:summary space', async () => {
    const repo = new InMemoryMemRepository();
    await repo.upsertNode(
      mintMemNode(TENANT, {
        userId: USER,
        spaceName: 'conversation:summary',
        nodeType: 'conversation_summary',
        content: { text: 'Discussed pricing last week.' },
        source: { type: 'conversation', refId: 'conv-raw-1', provenance: [] },
      }),
    );

    const result = await runMemSessionInitQuery(
      memService(repo),
      { tenantId: TENANT, actorType: 'external_api', scopes: ['mem:*'] },
      { userId: USER, maxTokens: 1200 },
    );

    expect(result.longTerm.conversationSummaries).toHaveLength(1);
    expect(result.longTerm.conversationSummaries[0]?.summary).toContain('pricing');
    expect(result.planJson.nodeCounts['conversation:summary']).toBeGreaterThan(0);
  });

  it('filters session notes by sessionId and strips raw_turn tags', async () => {
    const repo = new InMemoryMemRepository();
    await repo.upsertNode(
      mintMemNode(TENANT, {
        userId: USER,
        spaceName: 'session:short-term',
        nodeType: 'session_note',
        content: { text: 'Current session note.' },
        source: { type: 'session', refId: SESSION, provenance: [] },
      }),
    );
    await repo.upsertNode(
      mintMemNode(TENANT, {
        userId: USER,
        spaceName: 'session:short-term',
        nodeType: 'raw_turn',
        content: { text: 'Full transcript should not appear.' },
        tags: ['raw_turn'],
        source: { type: 'session', refId: SESSION, provenance: [] },
      }),
    );

    const result = await runMemSessionInitQuery(
      memService(repo),
      { tenantId: TENANT, actorType: 'external_api', scopes: ['mem:*'] },
      { userId: USER, sessionId: SESSION },
    );

    expect(result.shortTerm.sessionNotes).toHaveLength(1);
    expect(result.shortTerm.sessionNotes[0]?.text).toContain('Current session');
  });
});
