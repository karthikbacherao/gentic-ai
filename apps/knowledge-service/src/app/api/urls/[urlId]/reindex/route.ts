import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { tasks } from '@trigger.dev/sdk'

/**
 * POST /api/urls/[urlId]/reindex
 * Re-indexes a single URL by triggering the process-single-url job
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { urlId: string } }
) {
  try {
    const { urlId } = params

    // TODO: Add authentication/authorization here
    // Verify that the user owns this URL

    // Get the URL record to verify it exists and get necessary data
    const urlRecord = await db.askbDiscoveredUrl.findUnique({
      where: { id: urlId },
      select: { 
        id: true, 
        url: true, 
        tenantId: true,
        isEnabled: true
      }
    })

    if (!urlRecord) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'URL not found' 
        },
        { status: 404 }
      )
    }

    if (!urlRecord.isEnabled) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'URL is disabled. Enable it first to reindex.' 
        },
        { status: 400 }
      )
    }

    // Reset the URL status to DISCOVERED
    await db.askbDiscoveredUrl.update({
      where: { id: urlId },
      data: { 
        status: 'DISCOVERED',
        lastIndexed: null
      }
    })

    // Trigger the single URL processing job
    await tasks.trigger('process-single-url', {
      urlId: urlRecord.id,
      url: urlRecord.url,
      tenantId: urlRecord.tenantId
    })

    return NextResponse.json(
      { 
        success: true, 
        message: 'URL reindexing job queued successfully' 
      },
      { status: 202 }
    )
  } catch (error) {
    console.error('Error reindexing URL:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to reindex URL' 
      },
      { status: 500 }
    )
  }
}
