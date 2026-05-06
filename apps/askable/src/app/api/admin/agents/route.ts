import { NextResponse } from 'next/server';
import prisma from '@repo/database';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(): Promise<NextResponse> {
  try {
    const agents = await prisma.askbAgent.findMany({
      orderBy: { updatedAt: 'desc' },
      select: {
        id: true,
        name: true,
        type: true,
      },
      take: 200,
    });

    return NextResponse.json({ success: true, data: agents });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to load agents',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

