import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { invalidateModelCache } from '@repo/prisma-extension-redis';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import { assertUserMayAccessTenant } from '@/lib/admin/tenant-registry';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const VALID_AGENT_TYPES = ['qna', 'support', 'leads-qual', 'leads', 'presales'] as const;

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
    const { id, name, type, status, configuration, knowledgeSourceIds } = body;
    let { tenantId, userId } = body;

    const session = await resolveAdminSession(request);
    if (session) {
      userId = session.userId;
      const requestedTenantId =
        typeof tenantId === 'string' && tenantId.trim().length > 0
          ? tenantId.trim()
          : session.tenantId;
      try {
        await assertUserMayAccessTenant(
          requestedTenantId,
          session.userId,
          session.email,
        );
        tenantId = requestedTenantId;
      } catch {
        return NextResponse.json(
          { error: 'You do not have access to this workspace' },
          { status: 403 },
        );
      }
    }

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

    if (!hasPromptBuilderFields) {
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

    const dataCollection = typeNormalized === 'leads-qual' || typeNormalized === 'leads' || typeNormalized === 'presales';

    const configPayload: Record<string, unknown> = {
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
      ...(typeof configuration.businessContext === 'string' && configuration.businessContext.trim() && {
        businessContext: configuration.businessContext.trim(),
      }),
      ...(typeof configuration.agentContext === 'string' && configuration.agentContext.trim() && {
        agentContext: configuration.agentContext.trim(),
      }),
      // Omit to use the environment-backed default; persist explicit per-agent opt-outs.
      ...(typeof configuration.serverVadEnabled === 'boolean' && {
        serverVadEnabled: configuration.serverVadEnabled,
      }),
    };

    if (hasPromptBuilderFields) {
      // New agents store only prompt-builder inputs and override.
      // The effective system prompt is assembled at session-connect time.
      configPayload.role = configuration.role;
      configPayload.industry = configuration.industry;
      configPayload.category = configuration.category;
      configPayload.agentType = configuration.agentType;
      configPayload.valueSettings = configuration.valueSettings;
      configPayload.persona = configuration.persona;
      configPayload.complianceEnabled = configuration.complianceEnabled;
      configPayload.enabledComplianceStandards = configuration.enabledComplianceStandards;
      if (typeof configuration.channelType === 'string' && configuration.channelType.trim()) {
        configPayload.channelType = configuration.channelType.trim();
      }
      if (typeof configuration.knowledgeCollectionId === 'string' && configuration.knowledgeCollectionId.trim()) {
        configPayload.knowledgeCollectionId = configuration.knowledgeCollectionId.trim();
      }
      if (typeof configuration.knowledgeGraphTenantId === 'string' && configuration.knowledgeGraphTenantId.trim()) {
        configPayload.knowledgeGraphTenantId = configuration.knowledgeGraphTenantId.trim();
      }
      if (typeof configuration.knowledgeGraphUserId === 'string' && configuration.knowledgeGraphUserId.trim()) {
        configPayload.knowledgeGraphUserId = configuration.knowledgeGraphUserId.trim();
      }
      if (configuration.roleUx && typeof configuration.roleUx === 'object') {
        configPayload.roleUx = configuration.roleUx;
      }
      if (configuration.agentUx && typeof configuration.agentUx === 'object') {
        configPayload.agentUx = configuration.agentUx;
      }
      if (configuration.industryUx && typeof configuration.industryUx === 'object') {
        configPayload.industryUx = configuration.industryUx;
      }
      if (typeof configuration.configurationVersion === 'number') {
        configPayload.configurationVersion = configuration.configurationVersion;
      }
      if (typeof configuration.actorUserId === 'string' && configuration.actorUserId.trim()) {
        configPayload.actorUserId = configuration.actorUserId.trim();
      }
      if (configuration.systemPromptOverride && typeof configuration.systemPromptOverride === 'string' && configuration.systemPromptOverride.trim()) {
        configPayload.systemPromptOverride = configuration.systemPromptOverride.trim();
      }
    } else {
      // Legacy/manual agents keep storing full systemPrompt in DB.
      configPayload.systemPrompt = configuration.systemPrompt.trim();
    }

    // AS-W-2-6-C: persist enableHandoff + handoffConfig (maps agentUx.handoffEnabled)
    {
      const { parseAndNormalizeHandoffConfig } = await import('@/lib/handoff/persist-config');
      const handoffFields = parseAndNormalizeHandoffConfig(configuration as Record<string, unknown>);
      if (handoffFields.enableHandoff !== undefined) {
        configPayload.enableHandoff = handoffFields.enableHandoff;
      }
      if (handoffFields.handoffConfig) {
        configPayload.handoffConfig = handoffFields.handoffConfig;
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

    if (typeNormalized === 'presales') {
      configPayload.collectDataEnabled = true;
      const presales = configuration.preSalesConfig && typeof configuration.preSalesConfig === 'object' ? configuration.preSalesConfig as Record<string, unknown> : undefined;
      if (!presales || !Array.isArray(presales.outcomes) || presales.outcomes.length === 0) {
        return NextResponse.json(
          { error: 'PreSales agents require preSalesConfig.outcomes with at least one of: schedule_call, transfer_to_agent' },
          { status: 400 }
        );
      }
      const validOutcomes = (presales.outcomes as unknown[]).filter((o) => o === 'schedule_call' || o === 'transfer_to_agent');
      if (validOutcomes.length === 0) {
        return NextResponse.json(
          { error: 'preSalesConfig.outcomes must include at least one of: schedule_call, transfer_to_agent' },
          { status: 400 }
        );
      }
      configPayload.preSalesConfig = {
        outcomes: validOutcomes,
        workflows: Array.isArray(presales.workflows)
          ? (presales.workflows as Record<string, unknown>[]).map((w) => ({
              name: typeof w.name === 'string' ? w.name : undefined,
              type: w.type === 'questions' || w.type === 'nurture' || w.type === 'objection_handling' ? w.type : undefined,
              questions: Array.isArray(w.questions) ? (w.questions as unknown[]).filter((q: unknown) => typeof q === 'string') : undefined,
              guidelines: typeof w.guidelines === 'string' ? w.guidelines : undefined,
            }))
          : undefined,
        scheduleCallConfig:
          presales.scheduleCallConfig && typeof presales.scheduleCallConfig === 'object'
            ? {
                bookingUrl: typeof (presales.scheduleCallConfig as Record<string, unknown>).bookingUrl === 'string' ? (presales.scheduleCallConfig as Record<string, unknown>).bookingUrl : undefined,
                webhookUrl: typeof (presales.scheduleCallConfig as Record<string, unknown>).webhookUrl === 'string' ? (presales.scheduleCallConfig as Record<string, unknown>).webhookUrl : undefined,
                guidelines: typeof (presales.scheduleCallConfig as Record<string, unknown>).guidelines === 'string' ? (presales.scheduleCallConfig as Record<string, unknown>).guidelines : undefined,
              }
            : undefined,
        transferConfig:
          presales.transferConfig && typeof presales.transferConfig === 'object'
            ? {
                qualificationConfig: (presales.transferConfig as Record<string, unknown>).qualificationConfig,
                handoffPhoneNumbers: Array.isArray((presales.transferConfig as Record<string, unknown>).handoffPhoneNumbers)
                  ? ((presales.transferConfig as Record<string, unknown>).handoffPhoneNumbers as unknown[]).filter((p: unknown) => typeof p === 'string')
                  : undefined,
                telephonyProvider: 'twilio',
              }
            : undefined,
      };
      // Mirror PreSales transfer phones into top-level handoff so post-call APIs work.
      const transferPhones = (configPayload.preSalesConfig as { transferConfig?: { handoffPhoneNumbers?: string[] } })
        ?.transferConfig?.handoffPhoneNumbers;
      if (validOutcomes.includes('transfer_to_agent') && transferPhones?.length) {
        configPayload.enableHandoff = true;
        if (!configPayload.handoffConfig) {
          configPayload.handoffConfig = {
            telephonyProvider: 'twilio',
            handoffPhoneNumbers: transferPhones,
          };
        }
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

    await invalidateModelCache('AskbAgent');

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
