const AGENT_CONFIG_CACHE_PREFIX = 'agent-config:';
const AGENT_CONFIG_CACHE_TTL_SEC = 60 * 60; // 1 hour for legacy; same key used for both
const AGENT_CONFIG_CACHE_TTL_NEW_SEC = 24 * 60 * 60; // 24 hours for new (DB) agents

export interface AgentConfig {
  agent_persona: {
    agent_name: string;
    persona: string;
    role: string;
    voice_tone: string;
    locale?: string;
    voice_parameters?: {
      language_code: string;
      name: string;
      ssml_gender: string;
    };
    proactive_greetings?: string[];
  };
  business_info: {
    business_name?: string;
    industry?: string;
    description?: string;
    value_proposition?: string;
    brand_values?: string[];
    contact?: {
      website?: string;
      email?: string;
    };
    location_based?: string;
  };
  product_categories?: Record<string, {
    name?: string;
    description?: string;
    examples?: string[];
    key_products?: string[];
    products?: string[];
    [key: string]: any; // Allow additional properties
  } | string>;
  popular_categories?: string[];
  agentPrompt: string;
  slug: string;
  screenshot_url: string; // Legacy field - kept for backward compatibility
  desktopScreenshotUrl?: string; // New field for desktop screenshot
  mobileScreenshotUrl?: string; // New field for mobile screenshot
  original_url: string;
  timestamp: string;
  /** When true, config is from legacy Redis/external API; when false, from DB (askable-ws). */
  isLegacyAgent?: boolean;
}

export async function getAgentConfig(slug: string): Promise<AgentConfig> {
  const { default: redis } = await import('@/lib/redis');
  const cacheKey = `${AGENT_CONFIG_CACHE_PREFIX}${slug}`;

  try {
    const cached = await redis.get<string>(cacheKey);
    if (cached) {
      const parsed = JSON.parse(cached) as AgentConfig;
      return parsed;
    }
  } catch {
    // ignore cache read errors
  }

  try {
    const fromDb = await getAgentConfigFromDb(slug);
    if (fromDb) {
      await redis.set(cacheKey, JSON.stringify(fromDb), { ex: AGENT_CONFIG_CACHE_TTL_NEW_SEC });
      return fromDb;
    }
  } catch (e) {
    console.error('[getAgentConfig] DB lookup failed:', e);
  }

  try {
    const response = await fetch(`https://gentic.in/api/get-agent-config/${slug}`, {
      next: { revalidate: 24 * 3600, tags: [`agent-config-${slug}`] } as any,
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch agent config: ${response.statusText}`);
    }
    const data = (await response.json()) as AgentConfig;
    data.isLegacyAgent = true;
    await redis.set(cacheKey, JSON.stringify(data), { ex: AGENT_CONFIG_CACHE_TTL_SEC });
    return data;
  } catch (error) {
    console.error('Error fetching agent config:', error);
    throw error;
  }
}

/**
 * Fetch demo config from DB for non-legacy (askable-ws) agents.
 * Returns null if no agent found or agent is legacy.
 */
async function getAgentConfigFromDb(slug: string): Promise<AgentConfig | null> {
  const { default: prisma } = await import('@repo/database');
  const agent = await prisma.askbAgent.findUnique({
    where: { id: slug },
    select: { id: true, name: true, configuration: true },
  });
  if (!agent) return null;
  const config = agent.configuration as Record<string, unknown> | null;
  if (!config || config.isLegacyAgent === true) return null;

  const desktopScreenshotUrl = (config.desktopScreenshotUrl as string) || (config.screenshot_url as string) || '';
  const mobileScreenshotUrl = (config.mobileScreenshotUrl as string) || '';
  const businessName = (config.businessName as string) || agent.name || slug;
  const originalUrl = (config.original_url as string) || '';

  const out: AgentConfig = {
    slug,
    agent_persona: {
      agent_name: businessName,
      persona: 'helpful assistant',
      role: 'Help customers with their questions.',
      voice_tone: 'Friendly and professional.',
      locale: (config.languageCode as string) || 'en-IN',
      voice_parameters: {
        language_code: (config.languageCode as string) || 'en-IN',
        name: 'en-IN-Wavenet-C',
        ssml_gender: 'FEMALE',
      },
    },
    business_info: { business_name: businessName },
    agentPrompt: (config.systemPrompt as string) || 'You are a helpful assistant.',
    screenshot_url: desktopScreenshotUrl,
    desktopScreenshotUrl: desktopScreenshotUrl || undefined,
    mobileScreenshotUrl: mobileScreenshotUrl || undefined,
    original_url: originalUrl,
    timestamp: new Date().toISOString(),
    isLegacyAgent: false,
  };
  return out;
}

