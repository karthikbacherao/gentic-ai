import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks } from '@trigger.dev/sdk/v3'
import { deleteDocumentsByWebsite } from '@/lib/supabase'

/**
 * POST /api/websites/[websiteId]/reindex
 * Re-indexes an entire website by deleting existing documents and re-triggering indexing
 */
export async function POST(request: Request, context: { params: Promise<{ websiteId: string }> }) {
  try {
    const { websiteId } = await context.params

    // TODO: Add authentication/authorization here
    // Verify that the user owns this website

    // Get the website to verify it exists and get tenantId
    const website = await db.askbWebsite.findUnique({
      where: { id: websiteId },
      select: { id: true, url: true, tenantId: true }
    })

    if (!website) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Website not found' 
        },
        { status: 404 }
      )
    }

    // Delete all existing documents for this website
    await deleteDocumentsByWebsite(websiteId, website.tenantId)

    // Reset all URL statuses to DISCOVERED
    await db.askbDiscoveredUrl.updateMany({
      where: { 
        websiteId,
        tenantId: website.tenantId
      },
      data: { 
        status: 'DISCOVERED',
        lastIndexed: null
      }
    })

    // Bypass crawling: trigger processing for existing discovered URLs only
    const urls = await db.askbDiscoveredUrl.findMany({
      where: {
        websiteId,
        tenantId: website.tenantId,
        isEnabled: true,
      },
      select: { id: true, url: true },
      orderBy: { firstSeen: 'asc' },
    })

    if (urls.length === 0) {
      return NextResponse.json(
        {
          success: true,
          message: 'No discovered URLs to reindex',
        },
        { status: 200 }
      )
    }

    await Promise.all(
      urls.map((u: { id: string; url: string }) =>
        tasks.trigger('process-single-url', {
          urlId: u.id,
          url: u.url,
          tenantId: website.tenantId,
        })
      )
    )

    return NextResponse.json(
      { 
        success: true, 
        message: `Queued reindex for ${urls.length} discovered URLs`
      },
      { status: 202 }
    )
  } catch (error) {
    console.error('Error reindexing website:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to reindex website' 
      },
      { status: 500 }
    )
  }
}
