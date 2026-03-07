import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/agents/[agentId]
 * Return agent by ID (for agents page).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ agentId: string }> }
): Promise<NextResponse> {
  try {
    const { agentId } = await params;
    if (!agentId?.trim()) {
      return NextResponse.json({ error: 'agentId is required' }, { status: 400 });
    }

    const agent = await prisma.askbAgent.findUnique({
      where: { id: agentId.trim() },
      select: {
        id: true,
        name: true,
        type: true,
        status: true,
        tenantId: true,
        userId: true,
        configuration: true,
        knowledgeSourceIds: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    return NextResponse.json({ data: agent });
  } catch (error) {
    console.error('[agents/[agentId]] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch agent', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
