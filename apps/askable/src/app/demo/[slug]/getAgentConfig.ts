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
}

export async function getAgentConfig(slug: string): Promise<AgentConfig> {
  try {
    // 'next' is a Next.js specific field on fetch in App Router to control caching.
    // Add a cache tag 'agent-config' for invalidation, in addition to revalidation time.
    const response = await fetch(`https://gentic.in/api/get-agent-config/${slug}`, {
      next: {
        revalidate: 24 * 3600, // Revalidate every 24 hours
        tags: [`agent-config-${slug}`], // Add cache tags for invalidation
      } as any // Type assertion to avoid TypeScript error for unknown 'next' property
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch agent config: ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching agent config:', error);
    throw error;
  }
}

