import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    let body: Record<string, unknown>;
    try {
      const raw = await request.text();
      if (!raw || !raw.trim()) {
        return NextResponse.json(
          { error: 'Request body is required' },
          { status: 400 }
        );
      }
      body = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const firstName = typeof body.firstName === 'string' ? body.firstName.trim() : undefined;
    const companyWebsite = typeof body.companyWebsite === 'string' ? body.companyWebsite.trim() : undefined;
    const challenge = typeof body.challenge === 'string' ? body.challenge : undefined;
    const source = typeof body.source === 'string' ? body.source : undefined;
    const metadata = body.metadata && typeof body.metadata === 'object' ? body.metadata : undefined;

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { error: 'Valid email address is required' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingEntry = await prisma.waitlist.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingEntry) {
      return NextResponse.json(
        { message: 'Email already registered for waitlist' },
        { status: 200 }
      );
    }

    // Create new waitlist entry
    const waitlistEntry = await prisma.waitlist.create({
      data: {
        email: email.toLowerCase(),
        tenantId: 'askable',
        status: 'pending',
        metadata: {
          source: source || 'homepage',
          timestamp: new Date().toISOString(),
          ...(firstName && { firstName }),
          ...(companyWebsite && { companyWebsite }),
          ...(challenge && { challenge }),
          ...(metadata && typeof metadata === 'object' ? metadata : {}),
        }
      }
    });

    return NextResponse.json(
      { 
        message: 'Successfully joined waitlist!',
        id: waitlistEntry.id 
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('Waitlist signup error:', error);
    return NextResponse.json(
      { error: 'Failed to join waitlist. Please try again.' },
      { status: 500 }
    );
  }
}
