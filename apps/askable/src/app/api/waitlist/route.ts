import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** Dynamic import so Prisma is only loaded at request time */
async function getPrisma() {
  const { PrismaClient } = await import('@prisma/client');
  return new PrismaClient();
}

export async function POST(request: NextRequest) {
  let prisma: Awaited<ReturnType<typeof getPrisma>> | null = null;
  try {
    prisma = await getPrisma();
    const { email, firstName, companyWebsite, challenge, source, metadata } = await request.json();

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
  } finally {
    if (prisma) {
      await prisma.$disconnect().catch(() => {}); // Ignore disconnect errors
    }
  }
}
