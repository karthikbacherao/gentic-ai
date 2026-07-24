import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { uncacheOptionsForModel } from '@repo/prisma-extension-redis';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const VALID_AGENT_TYPES = ['qna', 'support', 'leads-qual', 'leads', 'presales'] as const;

/** Shared with GET and with `uncacheOptionsForModel` so PATCH invalidates the same auto-cache keys. */
const ASKB_AGENT_GET_SELECT = {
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
} as const;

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
      select: ASKB_AGENT_GET_SELECT,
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

/**
 * PATCH /api/agents/[agentId]
 * Update an existing agent.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ agentId: string }> }
): Promise<NextResponse> {
  try {
    const { agentId } = await params;
    if (!agentId?.trim()) {
      return NextResponse.json({ error: 'agentId is required' }, { status: 400 });
    }

    const body = await request.json();
    const { name, tenantId, userId, type, status, configuration, knowledgeSourceIds } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'name is required and must be a non-empty string' }, { status: 400 });
    }
    if (!tenantId || typeof tenantId !== 'string' || tenantId.trim().length === 0) {
      return NextResponse.json({ error: 'tenantId is required and must be a non-empty string' }, { status: 400 });
    }
    if (!userId || typeof userId !== 'string' || userId.trim().length === 0) {
      return NextResponse.json({ error: 'userId is required and must be a non-empty string' }, { status: 400 });
    }

    const typeNormalized = typeof type === 'string' ? type.trim().toLowerCase() : '';
    if (!typeNormalized || !VALID_AGENT_TYPES.includes(typeNormalized as (typeof VALID_AGENT_TYPES)[number])) {
      return NextResponse.json(
        { error: `type is required and must be one of: ${VALID_AGENT_TYPES.join(', ')}` },
        { status: 400 }
      );
    }

    if (!configuration || typeof configuration !== 'object') {
      return NextResponse.json({ error: 'configuration is required and must be an object' }, { status: 400 });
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
          { error: 'configuration.systemPrompt is required when prompt builder fields are not provided' },
          { status: 400 }
        );
      }
    }

    if (knowledgeSourceIds !== undefined) {
      if (!Array.isArray(knowledgeSourceIds)) {
        return NextResponse.json({ error: 'knowledgeSourceIds must be an array if provided' }, { status: 400 });
      }
      if (!knowledgeSourceIds.every((id) => typeof id === 'string')) {
        return NextResponse.json({ error: 'All knowledgeSourceIds must be strings' }, { status: 400 });
      }
    }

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
      // For builder-based agents, persist only builder inputs and override.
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
    } else {
      // Legacy/manual agents keep storing full prompt.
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
      const presales = configuration.preSalesConfig && typeof configuration.preSalesConfig === 'object'
        ? configuration.preSalesConfig as Record<string, unknown>
        : undefined;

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
                bookingUrl: typeof (presales.scheduleCallConfig as Record<string, unknown>).bookingUrl === 'string'
                  ? (presales.scheduleCallConfig as Record<string, unknown>).bookingUrl
                  : undefined,
                webhookUrl: typeof (presales.scheduleCallConfig as Record<string, unknown>).webhookUrl === 'string'
                  ? (presales.scheduleCallConfig as Record<string, unknown>).webhookUrl
                  : undefined,
                guidelines: typeof (presales.scheduleCallConfig as Record<string, unknown>).guidelines === 'string'
                  ? (presales.scheduleCallConfig as Record<string, unknown>).guidelines
                  : undefined,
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

    const existing = await prisma.askbAgent.findUnique({ where: { id: agentId.trim() }, select: { id: true } });
    if (!existing) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
    }

    const idTrimmed = agentId.trim();
    const updated = await prisma.askbAgent.update({
      where: { id: idTrimmed },
      data: {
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
        type: true,
        status: true,
        tenantId: true,
        userId: true,
        configuration: true,
        knowledgeSourceIds: true,
        createdAt: true,
        updatedAt: true,
      },
      ...uncacheOptionsForModel(prisma, {
        model: 'AskbAgent',
        id: idTrimmed,
        findUniqueArgsVariants: [
          { where: { id: idTrimmed }, select: ASKB_AGENT_GET_SELECT },
        ],
      }),
    });

    return NextResponse.json({
      success: true,
      message: 'Agent updated successfully',
      data: updated,
    });
  } catch (error) {
    console.error('[agents/[agentId]] PATCH error:', error);
    return NextResponse.json(
      { error: 'Failed to update agent', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
