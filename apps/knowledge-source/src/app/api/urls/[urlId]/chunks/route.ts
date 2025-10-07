import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

/**
 * GET /api/urls/[urlId]/chunks
 * Retrieves all chunks for a specific URL in order
 */
export async function GET(request: Request, context: { params: Promise<{ urlId: string }> }) {
  try {
    const { urlId } = await context.params
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenantId') || 'demo-tenant'

    // Get all chunks for this URL, ordered by creation time
    const chunks = await db.askbDocument.findMany({
      where: { 
        urlId: urlId,
        tenantId: tenantId
      },
      select: {
        id: true,
        content: true,
        metadata: true,
        urlId: true,
        createdAt: true,
        updatedAt: true
      },
      orderBy: {
        createdAt: 'asc' // Order by creation time to maintain chunk sequence
      }
    })

    return NextResponse.json({
      success: true,
      chunks,
      total: chunks.length,
      urlId
    })
  } catch (error) {
    console.error('Error fetching chunks for URL:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch chunks for URL' 
      },
      { status: 500 }
    )
  }
}
