import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { tasks } from '@trigger.dev/sdk/v3'

// Validation schema for creating a website
const createWebsiteSchema = z.object({
  url: z.string().url('Invalid URL format'),
  tenantId: z.string().min(1, 'Tenant ID is required')
})

/**
 * POST /api/websites
 * Creates a new website and triggers indexing
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { url, tenantId } = createWebsiteSchema.parse(body)

    // TODO: Add authentication/authorization here
    // For now, we'll assume the tenantId is provided and valid

    // Create the website record
    const website = await db.askbWebsite.create({
      data: {
        url,
        tenantId,
        userId: tenantId
      }
    })

    console.log('trigginer website indexing')
    // Trigger the indexing job
    await tasks.trigger('index-website', {
      websiteId: website.id,
      tenantId: website.tenantId,
      url: website.url
    })

    return NextResponse.json(
      { 
        success: true, 
        websiteId: website.id,
        message: 'Website indexing job queued successfully' 
      },
      { status: 202 }
    )
  } catch (error) {
    console.error('Error creating website:', error)
    
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation error', 
          details: error.issues 
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to create website' 
      },
      { status: 500 }
    )
  }
}

/**
 * GET /api/websites?tenantId=xxx
 * Lists all websites for a tenant
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const tenantId = searchParams.get('tenantId')

    if (!tenantId) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Tenant ID is required' 
        },
        { status: 400 }
      )
    }

    // TODO: Add authentication/authorization here

    const websites = await db.askbWebsite.findMany({
      where: { tenantId },
      include: {
        discoveredUrls: {
          select: {
            id: true,
            url: true,
            status: true,
            isEnabled: true,
            lastIndexed: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json({
      success: true,
      websites
    })
  } catch (error) {
    console.error('Error fetching websites:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch websites' 
      },
      { status: 500 }
    )
  }
}
