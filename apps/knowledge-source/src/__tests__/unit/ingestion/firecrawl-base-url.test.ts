import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  FIRECRAWL_LOCAL_DEV_DEFAULT,
  resolveFirecrawlBaseUrl,
} from '@/lib/ingestion/firecrawl-base-url'

describe('resolveFirecrawlBaseUrl', () => {
  const priorBase = process.env.FIRECRAWL_BASE_URL
  const priorK8s = process.env.KUBERNETES_SERVICE_HOST

  afterEach(() => {
    if (priorBase === undefined) {
      delete process.env.FIRECRAWL_BASE_URL
    } else {
      process.env.FIRECRAWL_BASE_URL = priorBase
    }
    if (priorK8s === undefined) {
      delete process.env.KUBERNETES_SERVICE_HOST
    } else {
      process.env.KUBERNETES_SERVICE_HOST = priorK8s
    }
    vi.restoreAllMocks()
  })

  it('falls back to localhost when cluster DNS is set outside Kubernetes', () => {
    process.env.FIRECRAWL_BASE_URL =
      'http://firecrawl-api.firecrawl.svc.cluster.local:3002'
    delete process.env.KUBERNETES_SERVICE_HOST
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(resolveFirecrawlBaseUrl()).toBe(FIRECRAWL_LOCAL_DEV_DEFAULT)
    expect(warn).toHaveBeenCalled()
  })

  it('keeps cluster DNS when running inside Kubernetes', () => {
    const cluster = 'http://firecrawl-api.firecrawl.svc.cluster.local:3002'
    process.env.FIRECRAWL_BASE_URL = cluster
    process.env.KUBERNETES_SERVICE_HOST = '10.0.0.1'

    expect(resolveFirecrawlBaseUrl()).toBe(cluster)
  })

  it('keeps explicit localhost URL', () => {
    delete process.env.KUBERNETES_SERVICE_HOST
    process.env.FIRECRAWL_BASE_URL = 'http://127.0.0.1:3002'

    expect(resolveFirecrawlBaseUrl()).toBe('http://127.0.0.1:3002')
  })
})
