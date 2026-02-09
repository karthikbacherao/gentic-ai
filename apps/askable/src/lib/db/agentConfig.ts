import prisma from '@repo/database';

export interface AgentConfig {
  systemPrompt: string;
  languageCode?: string;
  allowedDomains?: string[];
  tenantId: string;
  userId: string;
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

    return {
      systemPrompt,
      languageCode,
      allowedDomains: Array.isArray(allowedDomains) ? allowedDomains : [],
      tenantId: agent.tenantId,
      userId: agent.userId,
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

