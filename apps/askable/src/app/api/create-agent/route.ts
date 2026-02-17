import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Dynamic import so Prisma is only loaded at request time */
async function getPrisma() {
  const { default: prisma } = await import('@repo/database');
  return prisma;
}

/**
 * POST /api/create-agent
 * 
 * Create a new agent. This endpoint only supports creation, not updates.
 * 
 * Request body:
 * - id: string (optional) - Human-readable agent ID. If not provided, a unique ID will be auto-generated.
 * - name: string (required)
 * - tenantId: string (required)
 * - userId: string (required)
 * - type: string (required) - 'qna' | 'support'
 * - status: string (optional) - 'draft' | 'active' | 'inactive' (default: 'draft')
 * - configuration: object (required)
 *   - systemPrompt: string (required)
 *   - languageCode: string (optional) - Language code for multilingual support
 * - knowledgeSourceIds: string[] (optional)
 */
export async function POST(request: NextRequest) {
  try {
    const prisma = await getPrisma();
    const body = await request.json();
    const { id, name, tenantId, userId, type, status, configuration, knowledgeSourceIds } = body;

    // Validate id if provided
    if (id !== undefined) {
      if (typeof id !== 'string' || id.trim().length === 0) {
        return NextResponse.json(
          { error: 'id must be a non-empty string if provided' },
          { status: 400 }
        );
      }
      // Validate ID format: lowercase letters, numbers, hyphens, underscores only
      const idPattern = /^[a-z0-9_-]+$/;
      if (!idPattern.test(id.trim())) {
        return NextResponse.json(
          { error: 'id must contain only lowercase letters, numbers, hyphens, and underscores' },
          { status: 400 }
        );
      }
      // Check if agent with this ID already exists
      const existingAgent = await prisma.askbAgent.findUnique({
        where: { id: id.trim() },
      });
      if (existingAgent) {
        return NextResponse.json(
          { error: `An agent with ID "${id.trim()}" already exists` },
          { status: 409 }
        );
      }
    }

    // Validate required fields
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json(
        { error: 'name is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    if (!tenantId || typeof tenantId !== 'string' || tenantId.trim().length === 0) {
      return NextResponse.json(
        { error: 'tenantId is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
      return NextResponse.json(
        { error: 'userId is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    if (!type || typeof type !== 'string' || !['qna', 'support'].includes(type)) {
      return NextResponse.json(
        { error: 'type is required and must be either "qna" or "support"' },
        { status: 400 }
      );
    }

    if (!configuration || typeof configuration !== 'object') {
      return NextResponse.json(
        { error: 'configuration is required and must be an object' },
        { status: 400 }
      );
    }

    if (
      !configuration.systemPrompt ||
      typeof configuration.systemPrompt !== 'string' ||
      configuration.systemPrompt.trim().length === 0
    ) {
      return NextResponse.json(
        { error: 'configuration.systemPrompt is required and must be a non-empty string' },
        { status: 400 }
      );
    }

    // Validate languageCode if provided
    if (
      configuration.languageCode &&
      typeof configuration.languageCode !== 'string'
    ) {
      return NextResponse.json(
        { error: 'configuration.languageCode must be a string if provided' },
        { status: 400 }
      );
    }

    // Validate knowledgeSourceIds if provided
    if (knowledgeSourceIds !== undefined) {
      if (!Array.isArray(knowledgeSourceIds)) {
        return NextResponse.json(
          { error: 'knowledgeSourceIds must be an array if provided' },
          { status: 400 }
        );
      }
      if (!knowledgeSourceIds.every((id) => typeof id === 'string')) {
        return NextResponse.json(
          { error: 'All knowledgeSourceIds must be strings' },
          { status: 400 }
        );
      }
    }

    // Validate status if provided
    const validStatuses = ['draft', 'active', 'inactive'];
    const finalStatus = status || 'draft';
    if (!validStatuses.includes(finalStatus)) {
      return NextResponse.json(
        { error: `status must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    // Create the agent
    const agent = await prisma.askbAgent.create({
      data: {
        ...(id && { id: id.trim() }),
        name: name.trim(),
        tenantId: tenantId.trim(),
        userId: userId.trim(),
        type: type,
        status: finalStatus,
        configuration: {
          systemPrompt: configuration.systemPrompt.trim(),
          ...(configuration.languageCode && {
            languageCode: configuration.languageCode.trim(),
          }),
          dataCollection: true,
        },
        knowledgeSourceIds: knowledgeSourceIds || [],
      },
      select: {
        id: true,
        name: true,
        tenantId: true,
        userId: true,
        type: true,
        status: true,
        configuration: true,
        knowledgeSourceIds: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: 'Agent created successfully',
        data: agent,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('[create-agent] Error creating agent:', error);

    // Handle Prisma unique constraint errors
    if (error instanceof Error && error.message.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'An agent with this configuration already exists' },
        { status: 409 }
      );
    }

    // Handle Prisma validation errors
    if (error instanceof Error && error.message.includes('Invalid')) {
      return NextResponse.json(
        { error: `Validation error: ${error.message}` },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: 'Failed to create agent',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
