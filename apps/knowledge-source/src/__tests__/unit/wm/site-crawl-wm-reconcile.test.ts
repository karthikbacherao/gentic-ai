import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  getKnowledgeWorkflowInstanceStatus: vi.fn(),
  completeKnowledgeWorkflowStep: vi.fn(),
}))

vi.mock('@/lib/wm/knowledge-workflow-manager-client', () => ({
  getKnowledgeWorkflowInstanceStatus: mocks.getKnowledgeWorkflowInstanceStatus,
  completeKnowledgeWorkflowStep: mocks.completeKnowledgeWorkflowStep,
}))

import { reconcileSiteCrawlWmAfterFanOut } from '@/lib/wm/site-crawl-wm-reconcile'

describe('reconcileSiteCrawlWmAfterFanOut', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('posts STEP_COMPLETED when WM is on fan_out_pages', async () => {
    mocks.getKnowledgeWorkflowInstanceStatus
      .mockResolvedValueOnce({
        instanceId: 'wm-1',
        status: 'RUNNING',
        currentStepId: 'fan_out_pages',
        definitionKey: 'knowledge.ingest.site.crawl',
        definitionVersion: 'v1',
      })
      .mockResolvedValueOnce({
        instanceId: 'wm-1',
        status: 'COMPLETED',
        currentStepId: null,
        definitionKey: 'knowledge.ingest.site.crawl',
        definitionVersion: 'v1',
      })
    mocks.completeKnowledgeWorkflowStep.mockResolvedValue({ ok: true })

    const result = await reconcileSiteCrawlWmAfterFanOut({
      tenantId: 'dev-tenant',
      parentJobId: 'crawl-1',
      wmInstanceId: 'wm-1',
      pagesQueued: 7,
    })

    expect(result.reconciled).toBe(true)
    expect(mocks.completeKnowledgeWorkflowStep).toHaveBeenCalledWith(
      expect.objectContaining({
        stepId: 'fan_out_pages',
        instanceId: 'wm-1',
      }),
    )
  })

  it('skips when WM is already terminal', async () => {
    mocks.getKnowledgeWorkflowInstanceStatus.mockResolvedValue({
      instanceId: 'wm-1',
      status: 'COMPLETED',
      currentStepId: null,
      definitionKey: 'knowledge.ingest.site.crawl',
      definitionVersion: 'v1',
    })

    const result = await reconcileSiteCrawlWmAfterFanOut({
      tenantId: 'dev-tenant',
      parentJobId: 'crawl-1',
      wmInstanceId: 'wm-1',
    })

    expect(result.reconciled).toBe(false)
    expect(result.reason).toBe('wm_terminal')
    expect(mocks.completeKnowledgeWorkflowStep).not.toHaveBeenCalled()
  })
})
