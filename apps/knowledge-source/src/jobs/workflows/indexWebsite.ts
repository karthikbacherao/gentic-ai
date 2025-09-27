/* eslint-disable @typescript-eslint/no-unused-vars */
import { z } from 'zod'
import { discoverAndStoreUrls } from '@/lib/services/firecrawl'
import { db } from '@/lib/db'
import { processSingleUrl } from './processSingleUrl'
import { logger, task, tasks, wait } from "@trigger.dev/sdk/v3";

export const indexWebsite = task({
  id: 'index-website',
  maxDuration: 300, // 5 minutes
  run: async (payload: {
    websiteId: string
    tenantId: string
    url: string
  }, { ctx }) => {
    console.log(`Starting indexing for website: ${payload.url} ${payload.tenantId}`)

    try {
      // Step 1: Use Firecrawl to discover all URLs
      // Get website to retrieve userId for attribution
      const website = await db.askbWebsite.findUnique({
        where: { id: payload.websiteId, tenantId: payload.tenantId },
        select: { userId: true },
      })

      const discoveredUrls = await discoverAndStoreUrls({
        url: payload.url,
        websiteId: payload.websiteId,
        tenantId: payload.tenantId,
        userId: website?.userId || payload.tenantId,
      })

      if (!discoveredUrls || discoveredUrls.length === 0) {
        logger.warn('No URLs discovered. Ending job.')
        return
      }

      // Step 2: Fan out and trigger a job for each URL
      logger.log(`Discovered ${discoveredUrls.length} URLs. Triggering individual processing jobs.`)
      
      const runs = await Promise.all(
        discoveredUrls.map((urlRecord) =>
          tasks.trigger('process-single-url', {
            urlId: urlRecord.id,
            url: urlRecord.url,
            tenantId: payload.tenantId,
          })
        )
      )

      logger.log(`Successfully triggered ${runs.length} URL processing jobs.`)
    } catch (error) {
      logger.error('Error in website indexing workflow:', error as Record<string, unknown>)
      throw error
    }
  },
})