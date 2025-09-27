/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'

// Validation schema for toggling URL enabled status
const toggleUrlSchema = z.object({
  isEnabled: z.boolean()
})

/**
 * PATCH /api/urls/[urlId]/toggle
 * Toggles the enabled/disabled status of a URL
 */
export async function PATCH(request: Request, context: any) {
  try {
    const { urlId } = await context.params
    const body = await request.json()
    const { isEnabled } = toggleUrlSchema.parse(body)

    // TODO: Add authentication/authorization here
    // Verify that the user owns this URL

    // Update the URL's enabled status
    const updatedUrl = await db.askbDiscoveredUrl.update({
      where: { id: urlId },
      data: { isEnabled },
      select: {
        id: true,
        url: true,
        isEnabled: true,
        status: true
      }
    })

    return NextResponse.json({
      success: true,
      url: updatedUrl,
      message: `URL ${isEnabled ? 'enabled' : 'disabled'} successfully`
    })
  } catch (error) {
    console.error('Error toggling URL:', error)
    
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
        error: 'Failed to toggle URL status' 
      },
      { status: 500 }
    )
  }
}
