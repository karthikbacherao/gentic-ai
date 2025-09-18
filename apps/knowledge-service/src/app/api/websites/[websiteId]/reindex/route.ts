import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks } from '@trigger.dev/sdk'
import { deleteDocumentsByWebsite } from '@/lib/supabase'

/**
 * POST /api/websites/[websiteId]/reindex
 * Re-indexes an entire website by deleting existing documents and re-triggering indexing
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { websiteId: string } }
) {
  try {
    const { websiteId } = params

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

    // Trigger the indexing job
    await tasks.trigger('index-website', {
      websiteId: website.id,
      tenantId: website.tenantId,
      url: website.url
    })

    return NextResponse.json(
      { 
        success: true, 
        message: 'Website reindexing job queued successfully' 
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
