import prisma from '@repo/database';

/** Status text keys for askable-ws widget; values are shown in the status area. */
export interface WidgetStatusTexts {
  clickToSpeak?: string;
  connecting?: string;
  listening?: string;
  speaking?: string;
  connectionTimeout?: string;
  submittingEmail?: string;
  done?: string;
}

/** Widget UI config from agent configuration (color, status texts). */
export interface WidgetUiConfig {
  color?: string;
  statusTexts?: WidgetStatusTexts;
}

/** E-commerce configuration for agent */
export interface ECommerceConfig {
  shopifyUrl?: string;
  enableSearchProducts?: boolean;
  enableAddToCart?: boolean;
  enableBeginCheckout?: boolean;
  // Future: enableCustomerInfo, etc.
}

/** Qualification config for sales handoff (AS-W-2-6): guidelines and questions before transferring to human. */
export interface HandoffQualificationConfig {
  /** Instructions for the AI on when to offer handoff (e.g. high-intent lead). */
  guidelines?: string;
  /** Qualifying questions to ask before handoff (e.g. budget, timeline, product interest). */
  questions?: string[];
  /** Minimum number of answers required before allowing handoff (default: all questions). */
  minAnswers?: number;
}

/** Handoff config for sales handoff (AS-W-2-6): qualification + phone numbers. */
export interface HandoffConfig {
  /** Guidelines and questions for phone agents before transfer. */
  qualificationConfig?: HandoffQualificationConfig;
  /** Phone numbers for sales/support (Exotel format). First available or round-robin can be used. */
  handoffPhoneNumbers?: string[];
}

export interface AgentConfig {
  systemPrompt: string;
  languageCode?: string;
  allowedDomains?: string[];
  tenantId: string;
  userId: string;
  /** Optional widget UI (color, status texts) for askable-ws widget. */
  widgetUi?: WidgetUiConfig;
  /** When true, agent is configured to collect lead/customer data (e.g. Leads agents); enables send_collected_data tool on phone/Exotel. */
  collectDataEnabled?: boolean;
  /** When true, enables e-commerce integration features (product search, cart, checkout). */
  enableEcommerce?: boolean;
  /** E-commerce platform configuration (Shopify, etc.) */
  eCommerce?: ECommerceConfig;
  /** Comma-separated admin emails to receive conversation summary emails for this agent (AS-WS-2-12). When set, summaries are sent to these addresses and BCC to Askable admins from env. */
  summaryEmailRecipients?: string;
  /** When true, enables sales handoff: website agents collect phone and initiate callback; phone agents ask qualifying questions and transfer (AS-W-2-6). */
  enableHandoff?: boolean;
  /** Handoff configuration: qualification guidelines/questions and handoff phone numbers. */
  handoffConfig?: HandoffConfig;
}

/**
 * Get agent configuration by siteId (which maps to tenantId or agentId)
 * @param siteId - Site identifier (can be tenantId or agentId)
 * @returns Agent configuration including system prompt and allowed domains
 */
export async function getAgentConfigBySiteId(siteId: string): Promise<AgentConfig | null> {
  try {
    // First try to find by agent ID
    let agent = await prisma.askbAgent.findUnique({
      where: { id: siteId },
      select: {
        tenantId: true,
        userId: true,
        configuration: true,
        status: true,
      },
    });

    // If not found by ID, try to find by tenantId
    if (!agent) {
      const agents = await prisma.askbAgent.findMany({
        where: {
          tenantId: siteId,
          status: 'active',
        },
        orderBy: {
          updatedAt: 'desc',
        },
        take: 1,
        select: {
          tenantId: true,
          userId: true,
          configuration: true,
          status: true,
        },
      });
      agent = agents[0] || null;
    }

    if (!agent) {
      return null;
    }

    const config = agent.configuration as any;
    
    // Extract system prompt from configuration
    // Configuration structure may vary, so we check multiple possible locations
    const systemPrompt = 
      config?.systemPrompt || 
      config?.agentPrompt || 
      config?.system_instruction ||
      config?.prompt ||
      'You are a helpful AI assistant.';

    // Extract language code from configuration
    // This is used for multilingual phone call agents
    const languageCode = 
      config?.languageCode || 
      config?.language || 
      config?.lang ||
      undefined;

    // Extract allowed domains from configuration or deployment settings
    const allowedDomains = 
      config?.allowedDomains || 
      config?.deploymentSettings?.allowedDomains ||
      [];

    // Extract widget UI config (color, status texts for askable-ws)
    const widgetUi = config?.widgetUi
      ? {
          color: config.widgetUi.color,
          statusTexts: config.widgetUi.statusTexts && typeof config.widgetUi.statusTexts === 'object'
            ? config.widgetUi.statusTexts
            : undefined,
        }
      : undefined;

    // Leads/data-collection agents: enable send_collected_data tool on phone/Exotel
    const collectDataEnabled =
      config?.collectDataEnabled === true ||
      config?.dataCollection === true ||
      (typeof config?.type === 'string' && config.type.toLowerCase() === 'leads');

    // E-commerce integration: enable e-commerce features if flag is set
    const enableEcommerce = config?.enableEcommerce === true;
    const eCommerce = config?.eCommerce && typeof config.eCommerce === 'object'
      ? {
          shopifyUrl: config.eCommerce.shopifyUrl,
          enableSearchProducts: config.eCommerce.enableSearchProducts === true,
          enableAddToCart: config.eCommerce.enableAddToCart === true,
          enableBeginCheckout: config.eCommerce.enableBeginCheckout === true,
        }
      : undefined;

    // AS-WS-2-12: agent-level conversation summary email recipients
    const summaryEmailRecipients =
      typeof config?.summaryEmailRecipients === 'string' && config.summaryEmailRecipients.trim()
        ? config.summaryEmailRecipients.trim()
        : undefined;

    // AS-W-2-6: sales handoff (enableHandoff + handoffConfig)
    const enableHandoff = config?.enableHandoff === true;
    const rawHandoff = config?.handoffConfig && typeof config.handoffConfig === 'object' ? config.handoffConfig : undefined;
    const handoffConfig: HandoffConfig | undefined = rawHandoff
      ? {
          qualificationConfig:
            rawHandoff.qualificationConfig && typeof rawHandoff.qualificationConfig === 'object'
              ? {
                  guidelines:
                    typeof rawHandoff.qualificationConfig.guidelines === 'string'
                      ? rawHandoff.qualificationConfig.guidelines
                      : undefined,
                  questions: Array.isArray(rawHandoff.qualificationConfig.questions)
                    ? rawHandoff.qualificationConfig.questions.filter((q: unknown) => typeof q === 'string')
                    : undefined,
                  minAnswers:
                    typeof rawHandoff.qualificationConfig.minAnswers === 'number'
                      ? rawHandoff.qualificationConfig.minAnswers
                      : undefined,
                }
              : undefined,
          handoffPhoneNumbers: Array.isArray(rawHandoff.handoffPhoneNumbers)
            ? rawHandoff.handoffPhoneNumbers.filter((p: unknown) => typeof p === 'string')
            : undefined,
        }
      : undefined;

    return {
      systemPrompt,
      languageCode,
      allowedDomains: Array.isArray(allowedDomains) ? allowedDomains : [],
      tenantId: agent.tenantId,
      userId: agent.userId,
      widgetUi,
      collectDataEnabled: !!collectDataEnabled,
      enableEcommerce: !!enableEcommerce,
      eCommerce,
      summaryEmailRecipients,
      enableHandoff: !!enableHandoff,
      handoffConfig: enableHandoff ? handoffConfig : undefined,
    };
  } catch (error) {
    console.error('[getAgentConfigBySiteId] Error fetching agent config:', error);
    return null;
  }
}

/**
 * Validate origin against allowed domains
 * @param origin - Request origin (e.g., "https://example.com")
 * @param allowedDomains - Array of allowed domain patterns
 * @returns true if origin is allowed
 */
export function validateOrigin(origin: string, allowedDomains: string[]): boolean {
  if (!allowedDomains || allowedDomains.length === 0) {
    // If no domains specified, allow all (for development/testing)
    return true;
  }

  try {
    const originUrl = new URL(origin);
    const originHost = originUrl.hostname.toLowerCase();
    const originHostWithPort = originUrl.port
      ? `${originHost}:${originUrl.port}`
      : originHost;

    return allowedDomains.some((domain) => {
      const domainPattern = domain.toLowerCase().replace(/^https?:\/\//, '');
      
      // Exact match (hostname only or hostname:port)
      if (domainPattern === originHost || domainPattern === originHostWithPort) {
        return true;
      }
      
      // Wildcard subdomain match (e.g., *.example.com)
      if (domainPattern.startsWith('*.')) {
        const baseDomain = domainPattern.slice(2);
        return originHost === baseDomain || originHost.endsWith('.' + baseDomain);
      }
      
      // Subdomain match (e.g., example.com matches www.example.com)
      return originHost === domainPattern || originHost.endsWith('.' + domainPattern);
    });
  } catch (error) {
    console.error('[validateOrigin] Error parsing origin:', error);
    return false;
  }
}

