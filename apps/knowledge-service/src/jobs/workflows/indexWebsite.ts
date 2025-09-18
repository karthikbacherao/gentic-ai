import { task, tasks } from '@trigger.dev/sdk'
import { z } from 'zod'
import { discoverAndStoreUrls } from '@/lib/services/firecrawl'
import { db } from '@/lib/db'
import { processSingleUrl } from './processSingleUrl'

export const indexWebsite = task({
  id: 'index-website',
  run: async (payload: {
    websiteId: string
    tenantId: string
    url: string
  }) => {
    console.log(`Starting indexing for website: ${payload.url}`)

    try {
      // Step 1: Use Firecrawl to discover all URLs
      const discoveredUrls = await discoverAndStoreUrls({
        url: payload.url,
        websiteId: payload.websiteId,
        tenantId: payload.tenantId,
      })

      if (!discoveredUrls || discoveredUrls.length === 0) {
        console.warn('No URLs discovered. Ending job.')
        return
      }

      // Step 2: Fan out and trigger a job for each URL
      console.log(`Discovered ${discoveredUrls.length} URLs. Triggering individual processing jobs.`)
      
      const runs = await Promise.all(
        discoveredUrls.map((urlRecord) =>
          tasks.trigger('process-single-url', {
            urlId: urlRecord.id,
            url: urlRecord.url,
            tenantId: payload.tenantId,
          })
        )
      )

      console.log(`Successfully triggered ${runs.length} URL processing jobs.`)
    } catch (error) {
      console.error('Error in website indexing workflow:', error)
      throw error
    }
  },
})
