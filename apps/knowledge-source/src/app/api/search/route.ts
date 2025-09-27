/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { searchDocuments, getSearchSuggestions, getSearchAnalytics } from '@/lib/services/search'

// Validation schema for search requests
const searchSchema = z.object({
  query: z.string().min(1, 'Query cannot be empty').max(500, 'Query too long'),
  limit: z.number().min(1).max(100).optional(),
  threshold: z.number().min(0).max(1).optional(),
  tenantId: z.string().min(1, 'Tenant ID is required'),
  
  // Filtering options
  websiteIds: z.array(z.string()).optional(),
  urlIds: z.array(z.string()).optional(),
  providers: z.array(z.enum(['openai', 'google'])).optional(),
  dateRange: z.object({
    start: z.string().datetime(),
    end: z.string().datetime()
  }).optional(),
  
  // Ranking and scoring
  rankingMethod: z.enum(['similarity', 'hybrid', 'relevance']).optional(),
  boostRecent: z.boolean().optional(),
  boostPopular: z.boolean().optional(),
  
  // Chunk-level filtering
  minChunkLength: z.number().min(0).optional(),
  maxChunkLength: z.number().min(0).optional(),
  excludeMetadata: z.array(z.string()).optional(),
  
  // Advanced options
  includeMetadata: z.boolean().optional(),
  includeContent: z.boolean().optional(),
  groupByUrl: z.boolean().optional()
})

/**
 * POST /api/search
 * Perform vector similarity search with configurable parameters
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const validatedData = searchSchema.parse(body)
    
    // Convert date strings to Date objects if provided
    const searchConfig: any = { ...validatedData }
    if (validatedData.dateRange) {
      searchConfig.dateRange = {
        start: new Date(validatedData.dateRange.start),
        end: new Date(validatedData.dateRange.end)
      }
    }
    
    const results = await searchDocuments(searchConfig)
    
    const response = NextResponse.json({
      success: true,
      ...results
    })
    
    // Add CORS headers
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
    
    return response
    
  } catch (error) {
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
    
    console.error('Search error:', error)
    const response = NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Search failed' 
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

/**
 * GET /api/search
 * Get search suggestions and analytics
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const tenantId = searchParams.get('tenantId')
    const query = searchParams.get('query')
    const action = searchParams.get('action') || 'suggestions'
    
    if (!tenantId) {
      const response = NextResponse.json(
        { success: false, error: 'Tenant ID is required' },
        { status: 400 }
      )
      
      // Add CORS headers
      response.headers.set('Access-Control-Allow-Origin', '*')
      response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
      
      return response
    }
    
    switch (action) {
      case 'suggestions':
        if (!query) {
          const response = NextResponse.json(
            { success: false, error: 'Query is required for suggestions' },
            { status: 400 }
          )
          
          // Add CORS headers
          response.headers.set('Access-Control-Allow-Origin', '*')
          response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
          response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
          
          return response
        }
        
        const suggestions = await getSearchSuggestions(tenantId, query)
        const suggestionsResponse = NextResponse.json({
          success: true,
          suggestions
        })
        
        // Add CORS headers
        suggestionsResponse.headers.set('Access-Control-Allow-Origin', '*')
        suggestionsResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        suggestionsResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
        
        return suggestionsResponse
      
      case 'analytics':
        const timeRange = searchParams.get('timeRange')
        let analyticsTimeRange
        if (timeRange) {
          const [start, end] = timeRange.split(',')
          analyticsTimeRange = {
            start: new Date(start),
            end: new Date(end)
          }
        }
        
        const analytics = await getSearchAnalytics(tenantId, analyticsTimeRange)
        const analyticsResponse = NextResponse.json({
          success: true,
          analytics
        })
        
        // Add CORS headers
        analyticsResponse.headers.set('Access-Control-Allow-Origin', '*')
        analyticsResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        analyticsResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
        
        return analyticsResponse
      
      default:
        const defaultResponse = NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        )
        
        // Add CORS headers
        defaultResponse.headers.set('Access-Control-Allow-Origin', '*')
        defaultResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        defaultResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Tenant-ID')
        
        return defaultResponse
    }
    
  } catch (error) {
    console.error('Search API error:', error)
    const response = NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Request failed' 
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
