/* eslint-disable @typescript-eslint/no-unused-vars */
import { task } from '@trigger.dev/sdk/v3'
import { tasks } from '@trigger.dev/sdk/v3'
import { db } from '@/lib/db'
import { discoverNewUrls } from '@/lib/services/firecrawl'
import { processSingleUrl } from './processSingleUrl'

export const weeklyRescan = task({
  id: 'weekly-rescan',
  run: async () => {
    console.log('Starting weekly rescan of all websites')

    try {
      // Step 1: Fetch all websites
      const websites = await db.askbWebsite.findMany({
        select: {
          id: true,
          url: true,
          tenantId: true
        }
      })

      if (websites.length === 0) {
        console.log('No websites found for rescan')
        return
      }

      console.log(`Found ${websites.length} websites to rescan`)

      // Step 2: Process each website
      for (const website of websites) {
        try {
          console.log(`Rescanning website: ${website.url}`)

          // Discover new URLs for this website
          const newUrls = await discoverNewUrls({
            websiteId: website.id,
            tenantId: website.tenantId
          })

          if (newUrls.length > 0) {
            console.log(`Found ${newUrls.length} new URLs for website ${website.url}`)

            // Trigger processing jobs for new URLs
            const runs = await Promise.all(
              newUrls.map((urlRecord) =>
                tasks.trigger('process-single-url', {
                  urlId: urlRecord.id,
                  url: urlRecord.url,
                  tenantId: website.tenantId,
                })
              )
            )

            console.log(`Triggered ${runs.length} processing jobs for new URLs from ${website.url}`)
          } else {
            console.log(`No new URLs found for website ${website.url}`)
          }
        } catch (error) {
          console.error(`Error rescanning website ${website.url}:`, error)
          // Continue with other websites even if one fails
        }
      }

      console.log('Weekly rescan completed')
    } catch (error) {
      console.error('Error in weekly rescan:', error)
      throw error
    }
  },
})
