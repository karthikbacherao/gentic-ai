import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getManagedEmbedding } from './managed-embedding-provider';

describe('managed-embedding-provider', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('falls back to deterministic local embedding when provider is unset', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const emb = await getManagedEmbedding('hello embedding');
    expect(fetchMock).not.toHaveBeenCalled();
    expect(Array.isArray(emb)).toBe(true);
    expect(emb.length).toBeGreaterThanOrEqual(2);
  });

  it('uses configured provider when it returns a valid embedding', async () => {
    vi.stubEnv('AGENT_MEM_EMBEDDING_PROVIDER_URL', 'https://embed.example/v1/embed');
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ embedding: [0.1, -0.2, 0.3] }), { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const emb = await getManagedEmbedding('hello embedding');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(emb).toEqual([0.1, -0.2, 0.3]);
  });
});

