import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { buildSystemPromptFromConfig } from '@/lib/prompts/build-from-config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const VALID_AGENT_TYPES = ['qna', 'support', 'leads-qual', 'leads'] as const;

/**
 * POST /api/create-agent
 *
 * Create a new agent. This endpoint only supports creation, not updates.
 *
 * Request body:
 * - id: string (optional)
 * - name: string (required)
 * - tenantId: string (required)
 * - userId: string (required)
 * - type: string (required) - 'qna' | 'support' | 'leads-qual' | 'leads'
 * - status: string (optional) - 'draft' | 'active' | 'inactive' (default: 'draft')
 * - configuration: object (required)
 *   - systemPrompt: string (optional if prompt builder fields provided)
 *   - languageCode: string (optional)
 *   - role, industry, category, valueSettings, complianceEnabled, systemPromptOverride (optional, for prompt builder)
 *   - leadsQualConfig, leadsQualCrmConfig, summaryEmailRecipients (optional, for leads-qual)
 * - knowledgeSourceIds: string[] (optional)
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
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

    const typeNormalized = typeof type === 'string' ? type.trim().toLowerCase() : '';
    if (!typeNormalized || !VALID_AGENT_TYPES.includes(typeNormalized as (typeof VALID_AGENT_TYPES)[number])) {
      return NextResponse.json(
        { error: `type is required and must be one of: ${VALID_AGENT_TYPES.join(', ')}` },
        { status: 400 }
      );
    }

    if (!configuration || typeof configuration !== 'object') {
      return NextResponse.json(
        { error: 'configuration is required and must be an object' },
        { status: 400 }
      );
    }

    const hasPromptBuilderFields =
      configuration.role != null ||
      configuration.industry != null ||
      configuration.category != null ||
      (Array.isArray(configuration.valueSettings) && configuration.valueSettings.length > 0) ||
      configuration.complianceEnabled === true;

    let systemPrompt: string;
    if (hasPromptBuilderFields) {
      systemPrompt = buildSystemPromptFromConfig(
        {
          role: configuration.role,
          industry: configuration.industry,
          category: configuration.category,
          agentType: configuration.agentType,
          valueSettings: configuration.valueSettings,
          persona: configuration.persona,
          complianceEnabled: configuration.complianceEnabled,
          enabledComplianceStandards: configuration.enabledComplianceStandards,
        },
        configuration.systemPromptOverride
      );
    } else {
      if (
        !configuration.systemPrompt ||
        typeof configuration.systemPrompt !== 'string' ||
        configuration.systemPrompt.trim().length === 0
      ) {
        return NextResponse.json(
          { error: 'configuration.systemPrompt is required when not using prompt builder (role/industry/category/valueSettings)' },
          { status: 400 }
        );
      }
      systemPrompt = configuration.systemPrompt.trim();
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

    const dataCollection = typeNormalized === 'leads-qual' || typeNormalized === 'leads';

    const configPayload: Record<string, unknown> = {
      systemPrompt,
      ...(configuration.languageCode && typeof configuration.languageCode === 'string' && {
        languageCode: configuration.languageCode.trim(),
      }),
      dataCollection,
      ...(configuration.allowedDomains && Array.isArray(configuration.allowedDomains) && {
        allowedDomains: configuration.allowedDomains,
      }),
      ...(typeof configuration.summaryEmailRecipients === 'string' && configuration.summaryEmailRecipients.trim() && {
        summaryEmailRecipients: configuration.summaryEmailRecipients.trim(),
      }),
    };

    if (hasPromptBuilderFields) {
      configPayload.role = configuration.role;
      configPayload.industry = configuration.industry;
      configPayload.category = configuration.category;
      configPayload.agentType = configuration.agentType;
      configPayload.valueSettings = configuration.valueSettings;
      configPayload.persona = configuration.persona;
      configPayload.complianceEnabled = configuration.complianceEnabled;
      configPayload.enabledComplianceStandards = configuration.enabledComplianceStandards;
      if (configuration.systemPromptOverride && typeof configuration.systemPromptOverride === 'string' && configuration.systemPromptOverride.trim()) {
        configPayload.systemPromptOverride = configuration.systemPromptOverride.trim();
      }
    }

    if (typeNormalized === 'leads-qual' || typeNormalized === 'leads') {
      configPayload.collectDataEnabled = true;
      if (configuration.leadsQualConfig && typeof configuration.leadsQualConfig === 'object') {
        const lq = configuration.leadsQualConfig as Record<string, unknown>;
        configPayload.leadsQualConfig = {
          guidelines: typeof lq.guidelines === 'string' ? lq.guidelines : undefined,
          qualifyingQuestions: Array.isArray(lq.qualifyingQuestions) ? lq.qualifyingQuestions.filter((q: unknown) => typeof q === 'string') : undefined,
          minAnswers: typeof lq.minAnswers === 'number' ? lq.minAnswers : undefined,
        };
      }
      if (configuration.leadsQualCrmConfig && typeof configuration.leadsQualCrmConfig === 'object') {
        const crm = configuration.leadsQualCrmConfig as Record<string, unknown>;
        configPayload.leadsQualCrmConfig = {
          enabled: crm.enabled === true,
          pushLeadUrl: typeof crm.pushLeadUrl === 'string' ? crm.pushLeadUrl.trim() || undefined : undefined,
          updateStatusUrl: typeof crm.updateStatusUrl === 'string' ? crm.updateStatusUrl.trim() || undefined : undefined,
          mqlStatusValue: typeof crm.mqlStatusValue === 'string' ? crm.mqlStatusValue.trim() || undefined : undefined,
        };
      }
    }

    // Create the agent (Prisma Json type accepts object)
    const agent = await prisma.askbAgent.create({
      data: {
        ...(id && { id: id.trim() }),
        name: name.trim(),
        tenantId: tenantId.trim(),
        userId: userId.trim(),
        type: typeNormalized,
        status: finalStatus,
        configuration: configPayload as object,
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
