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

    // Try to find existing website for this tenant/url
    const existing = await db.askbWebsite.findFirst({
      where: { tenantId, url }
    })

    const website = existing
      ? existing
      : await db.askbWebsite.create({
          data: {
            url,
            tenantId,
            userId: tenantId
          }
        })

    console.log('trigginer website indexing - ', website.tenantId)
    // Trigger the indexing job
    await tasks.trigger('index-website', {
      websiteId: website.id,
      tenantId: website.tenantId,
      url: website.url
    })

    const response = NextResponse.json(
      { 
        success: true, 
        websiteId: website.id,
        message: existing
          ? 'Website exists; indexing job queued successfully'
          : 'Website created; indexing job queued successfully' 
      },
      { status: 202 }
    )
    
    // Add CORS headers
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
    
    return response
  } catch (error) {
    console.error('Error creating website:', error)
    
    if (error instanceof z.ZodError) {
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Validation error', 
          details: error.issues 
        },
        { status: 400 }
      )
      
      // Add CORS headers
      response.headers.set('Access-Control-Allow-Origin', '*')
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
      
      return response
    }

    // Handle unique constraint errors gracefully
    // If two parallel requests race, fall back to finding the existing record
    try {
      const body = await request.json()
      const { url, tenantId } = createWebsiteSchema.parse(body)
      const fallback = await db.askbWebsite.findFirst({ where: { tenantId, url } })
      if (fallback) {
        // Trigger indexing and return success
        await tasks.trigger('index-website', {
          websiteId: fallback.id,
          tenantId: fallback.tenantId,
          url: fallback.url
        })
        return NextResponse.json(
          { success: true, websiteId: fallback.id, message: 'Website exists; indexing job queued successfully' },
          { status: 202 }
        )
      }
    } catch {}

    const response = NextResponse.json({ success: false, error: 'Failed to create website' }, { status: 500 })
    
    // Add CORS headers
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
    
    return response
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
      const response = NextResponse.json(
        { 
          success: false, 
          error: 'Tenant ID is required' 
        },
        { status: 400 }
      )
      
      // Add CORS headers
      response.headers.set('Access-Control-Allow-Origin', '*')
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
      
      return response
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

    const response = NextResponse.json({
      success: true,
      websites
    })
    
    // Add CORS headers
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
    
    return response
  } catch (error) {
    console.error('Error fetching websites:', error)
    const response = NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch websites' 
      },
      { status: 500 }
    )
    
    // Add CORS headers
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
    
    return response
  }
}
