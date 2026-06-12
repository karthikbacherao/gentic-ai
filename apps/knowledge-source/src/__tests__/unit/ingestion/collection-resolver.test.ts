import { beforeEach, describe, expect, it, vi } from 'vitest'

const mockFindUnique = vi.fn()

vi.mock('@/lib/db', () => ({
  db: {
    askbSourceBinding: {
      findUnique: (...args: unknown[]) => mockFindUnique(...args),
    },
    askbKnowledgeCollection: {
      upsert: vi.fn(),
    },
  },
}))

import { resolveKnowledgeCollectionIdFromBinding } from '@/lib/ingestion/collection-resolver'

describe('resolveKnowledgeCollectionIdFromBinding', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns collection id from binding', async () => {
    mockFindUnique.mockResolvedValue({ knowledgeCollectionId: 'col-1' })
    await expect(resolveKnowledgeCollectionIdFromBinding('binding-1')).resolves.toBe('col-1')
  })

  it('returns null when binding has no collection', async () => {
    mockFindUnique.mockResolvedValue({ knowledgeCollectionId: null })
    await expect(resolveKnowledgeCollectionIdFromBinding('binding-1')).resolves.toBeNull()
  })
})
