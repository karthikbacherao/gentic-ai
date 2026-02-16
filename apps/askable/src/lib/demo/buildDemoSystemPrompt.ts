import { defaultLanguageInstructions, defaultAgentInstructions } from '@/components/demo/defaultConfig';

/**
 * Legacy demo config shape (from external API / Redis).
 * Used to build a single systemPrompt for AskbAgent.
 */
export interface LegacyDemoConfig {
  agent_persona?: {
    agent_name?: string;
    persona?: string;
    role?: string;
    voice_tone?: string;
    locale?: string;
    voice_parameters?: { language_code?: string };
  };
  business_info?: {
    business_name?: string;
    industry?: string;
    description?: string;
    value_proposition?: string;
    brand_values?: string[];
    contact?: { website?: string; email?: string };
    location_based?: string;
  };
  product_categories?: Record<
    string,
    | string
    | {
        name?: string;
        description?: string;
        examples?: string[];
        key_products?: string[];
        products?: string[];
      }
  >;
  popular_categories?: string[];
  agentPrompt?: string;
  slug?: string;
}

/**
 * Build a single system prompt string from legacy demo config (external API shape).
 * Used when creating new AskbAgent entries from the create-demo flow.
 */
export function buildDemoSystemPrompt(config: LegacyDemoConfig, languageShort?: string): string {
  const { agent_persona, business_info, product_categories, popular_categories, agentPrompt } = config;
  const languageInstruction = defaultLanguageInstructions(languageShort);

  let productCategoriesText = '';
  if (product_categories && typeof product_categories === 'object') {
    const entries = Object.entries(product_categories);
    if (entries.length > 0) {
      productCategoriesText = '\n\nPRODUCT/SERVICE CATEGORIES:\n';
      entries.forEach(([key, category]) => {
        if (typeof category === 'object' && category !== null) {
          const name = category.name || key.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
          productCategoriesText += `\n${name.toUpperCase()}:\n`;
          if (category.description) productCategoriesText += `${category.description}\n`;
          if (category.examples?.length) {
            productCategoriesText += `Examples: ${category.examples.join(', ')}\n`;
          } else if (category.key_products?.length) {
            productCategoriesText += `Key Products: ${category.key_products.join(', ')}\n`;
          } else if (category.products?.length) {
            productCategoriesText += `Products: ${category.products.join(', ')}\n`;
          }
        } else if (typeof category === 'string') {
          productCategoriesText += `\n${String(category).toUpperCase()}\n`;
        }
      });
    }
  }

  let popularCategoriesText = '';
  if (popular_categories?.length) {
    popularCategoriesText = `\n\nPOPULAR CATEGORIES:\n${popular_categories.join(', ')}\n`;
  }

  let businessInfoText = '';
  if (business_info) {
    businessInfoText = '\n\nBUSINESS INFORMATION:\n';
    if (business_info.business_name) businessInfoText += `Business Name: ${business_info.business_name}\n`;
    if (business_info.industry) businessInfoText += `Industry: ${business_info.industry}\n`;
    if (business_info.description) businessInfoText += `Description: ${business_info.description}\n`;
    if (business_info.value_proposition) businessInfoText += `Value Proposition: ${business_info.value_proposition}\n`;
    if (business_info.brand_values?.length) {
      businessInfoText += `Brand Values: ${business_info.brand_values.join(', ')}\n`;
    }
    if (business_info.contact) {
      businessInfoText += '\nContact Information:\n';
      if (business_info.contact.website) businessInfoText += `- Website: ${business_info.contact.website}\n`;
      if (business_info.contact.email) businessInfoText += `- Email: ${business_info.contact.email}\n`;
    }
    if (business_info.location_based) businessInfoText += `\nDelivery: ${business_info.location_based}\n`;
  }

  const agentName = agent_persona?.agent_name ?? 'Assistant';
  const persona = agent_persona?.persona ?? 'helpful and professional';
  const role = agent_persona?.role ?? 'Help customers with their questions.';
  const voiceTone = agent_persona?.voice_tone ?? 'Friendly and professional.';
  const enhancedPrompt = `${agentPrompt ?? ''}${businessInfoText}${productCategoriesText}${popularCategoriesText}`;

  return `
${languageInstruction}

You are ${agentName}, ${persona}

${role}

Voice Tone: ${voiceTone}

${enhancedPrompt}

${defaultAgentInstructions}

User Question: You're now connected with the user. Start by introducing yourself as ${agentName} and offer to help them.

Please provide a helpful, engaging response that demonstrates your knowledge and shows care for the customer while being informative and friendly.
`.trim();
}
