/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/user-section/fetch-tenant-section
 *
 * Loads agent configuration from the database and maps it to TenantSectionInput.
 */

import { getAgentConfigBySiteId } from '@/lib/db/agentConfig';
import prisma from '@repo/database';
import type { TenantSectionInput } from '@repo/lib/gentic/user-section';
import { buildLanguageInstructions } from './language-instructions';
import type { AgentConfig, ECommerceConfig } from '@/lib/db/agentConfig';

const BUSINESS_CONTEXT_PREFIX =
  'You are configured for a specific Askable deployment with the following context:';

function readNonEmptyConfigString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Resolve tenant business copy from raw `AskbAgent.configuration` JSON.
 *
 * Uses explicit tenant fields only — never the resolved hierarchical system prompt
 * from {@link getAgentConfigBySiteId}.
 */
export function resolveBusinessContextFromConfiguration(
  configuration: Record<string, unknown>,
): string | undefined {
  const raw =
    readNonEmptyConfigString(configuration.businessContext) ??
    readNonEmptyConfigString(configuration.agentContext) ??
    readNonEmptyConfigString(configuration.systemPrompt) ??
    readNonEmptyConfigString(configuration.agentPrompt) ??
    readNonEmptyConfigString(configuration.system_instruction) ??
    readNonEmptyConfigString(configuration.prompt);

  if (!raw) return undefined;

  return `${BUSINESS_CONTEXT_PREFIX}\n${raw}`;
}

/**
 * Build e-commerce capability instructions from agent e-commerce config.
 */
function buildECommerceCapabilitiesText(config?: ECommerceConfig | null): string | undefined {
  if (!config) return undefined;

  const lines: string[] = [
    'You have access to e-commerce tools that allow you to help users shop and purchase products.',
    '',
    'Available e-commerce tools:',
  ];

  if (config.enableSearchProducts) {
    lines.push('- search_products: Search for products in the store.');
  }
  if (config.enableAddToCart) {
    lines.push('- add_to_cart: Add products to the shopping cart.', '- begin_checkout: Generate checkout URL.');
  }

  if (lines.length <= 3) return undefined;

  lines.push('', 'IMPORTANT: Use the appropriate tools when users ask to search, add to cart, or checkout.');
  return lines.join('\n');
}

/**
 * Build role/persona summary lines from agent config and raw configuration JSON.
 */
function buildRolePersonaText(agentConfig: AgentConfig, configuration: Record<string, unknown>): string {
  const parts: string[] = [];
  const role = typeof configuration.role === 'string' ? configuration.role : undefined;
  const agentType =
    configuration.agentType === 'website' || configuration.agentType === 'phone_call'
      ? configuration.agentType
      : undefined;
  const persona = Array.isArray(configuration.persona)
    ? configuration.persona.filter((p): p is string => typeof p === 'string')
    : [];

  if (role) parts.push(`Role: ${role}`);
  if (agentType) parts.push(`Agent type: ${agentType}`);
  if (persona.length) parts.push(`Persona traits: ${persona.join(', ')}`);
  if (agentConfig.voiceName) parts.push(`Voice: ${agentConfig.voiceName}`);

  return parts.join('\n');
}

/**
 * Map a loaded {@link AgentConfig} to {@link TenantSectionInput} for the user-section builder.
 *
 * @param agentId - Agent primary key.
 * @param agentConfig - Resolved agent configuration from `getAgentConfigBySiteId`.
 * @param configuration - Raw JSON configuration for prompt-builder fields.
 */
export function mapAgentConfigToTenantSectionInput(
  agentId: string,
  agentConfig: AgentConfig,
  configuration: Record<string, unknown> = {},
): TenantSectionInput {
  const businessContext = resolveBusinessContextFromConfiguration(configuration);

  return {
    tenantId: agentConfig.tenantId,
    agentId,
    agentConfig: {
      businessContext,
      rolePersona: buildRolePersonaText(agentConfig, configuration) || undefined,
      languageInstructions: buildLanguageInstructions(agentConfig.languageCode),
      eCommerceCapabilities: agentConfig.enableEcommerce
        ? buildECommerceCapabilitiesText(agentConfig.eCommerce)
        : undefined,
    },
  };
}

/**
 * Load agent from DB by siteId and produce {@link TenantSectionInput}.
 *
 * @param siteId - Agent id or tenant id used for session lookup.
 * @returns Tenant section input, or null when no agent is found.
 */
export async function fetchTenantSectionInput(siteId: string): Promise<TenantSectionInput | null> {
  const agentConfig = await getAgentConfigBySiteId(siteId);
  if (!agentConfig) return null;

  const agent = await prisma.askbAgent.findFirst({
    where: {
      OR: [{ id: siteId }, { tenantId: siteId, status: 'active' }],
    },
    select: { id: true, configuration: true },
    orderBy: { updatedAt: 'desc' },
  });

  const configuration =
    agent?.configuration && typeof agent.configuration === 'object'
      ? (agent.configuration as Record<string, unknown>)
      : {};

  return mapAgentConfigToTenantSectionInput(agent?.id ?? siteId, agentConfig, configuration);
}
