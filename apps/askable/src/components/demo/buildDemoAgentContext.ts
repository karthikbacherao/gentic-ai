import { AgentConfig } from '@/app/demo/[slug]/getAgentConfig';
import { defaultLanguageInstructions, defaultAgentInstructions } from './defaultConfig';
import { logger } from '@/lib/utils/logger';

export function buildDemoAgentContext(agentConfig: AgentConfig, languageShort?: string): string {
  const { agent_persona, business_info, product_categories, popular_categories, agentPrompt } = agentConfig;

  // Debug: log the core agentConfig fields we care about
  try {
    logger.debug('[buildDemoAgentContext] agentConfig', {
      slug: agentConfig.slug,
      businessName: business_info?.business_name,
      agentName: agent_persona?.agent_name,
      locale: (agent_persona as any)?.locale,
      voiceParameters: (agent_persona as any)?.voice_parameters,
      agentPromptPreview: agentPrompt?.slice(0, 400),
    });
  } catch {
    // ignore logging failures
  }

  // Get language instructions
  const languageInstruction = defaultLanguageInstructions(languageShort);

  // Build product categories string
  let productCategoriesText = '';
  if (product_categories) {
    const categoryEntries = Object.entries(product_categories);
    if (categoryEntries.length > 0) {
      productCategoriesText = '\n\nPRODUCT/SERVICE CATEGORIES:\n';
      categoryEntries.forEach(([key, category]) => {
        // Handle different category structures
        if (typeof category === 'object' && category !== null) {
          // Use category.name if available, otherwise use the key (capitalized)
          const categoryName = category.name || key.split('_').map(word => 
            word.charAt(0).toUpperCase() + word.slice(1)
          ).join(' ');
          
          productCategoriesText += `\n${categoryName.toUpperCase()}:\n`;
          
          if (category.description) {
            productCategoriesText += `${category.description}\n`;
          }
          
          // Handle different example/product property names
          if (category.examples && Array.isArray(category.examples)) {
            productCategoriesText += `Examples: ${category.examples.join(', ')}\n`;
          } else if (category.key_products && Array.isArray(category.key_products)) {
            productCategoriesText += `Key Products: ${category.key_products.join(', ')}\n`;
          } else if (category.products && Array.isArray(category.products)) {
            productCategoriesText += `Products: ${category.products.join(', ')}\n`;
          }
        } else if (typeof category === 'string') {
          // If category is just a string, use it as the name
          productCategoriesText += `\n${category.toUpperCase()}:\n`;
        }
      });
    }
  }

  // Build popular categories string
  let popularCategoriesText = '';
  if (popular_categories && popular_categories.length > 0) {
    popularCategoriesText = `\n\nPOPULAR CATEGORIES:\n${popular_categories.join(', ')}\n`;
  }

  // Build business info string
  let businessInfoText = '';
  if (business_info) {
    businessInfoText = '\n\nBUSINESS INFORMATION:\n';
    if (business_info.business_name) {
      businessInfoText += `Business Name: ${business_info.business_name}\n`;
    }
    if (business_info.industry) {
      businessInfoText += `Industry: ${business_info.industry}\n`;
    }
    if (business_info.description) {
      businessInfoText += `Description: ${business_info.description}\n`;
    }
    if (business_info.value_proposition) {
      businessInfoText += `Value Proposition: ${business_info.value_proposition}\n`;
    }
    if (business_info.brand_values && business_info.brand_values.length > 0) {
      businessInfoText += `Brand Values: ${business_info.brand_values.join(', ')}\n`;
    }
    if (business_info.contact) {
      businessInfoText += '\nContact Information:\n';
      if (business_info.contact.website) {
        businessInfoText += `- Website: ${business_info.contact.website}\n`;
      }
      if (business_info.contact.email) {
        businessInfoText += `- Email: ${business_info.contact.email}\n`;
      }
    }
    if (business_info.location_based) {
      businessInfoText += `\nDelivery: ${business_info.location_based}\n`;
    }
  }

  // Concatenate agent prompt with business info and product categories
  const enhancedAgentPrompt = `${agentPrompt}${businessInfoText}${productCategoriesText}${popularCategoriesText}`;

  try {
    logger.debug('[buildDemoAgentContext] enhancedAgentPrompt', {
      length: enhancedAgentPrompt?.length,
      preview: enhancedAgentPrompt?.slice(0, 400),
    });
  } catch {
    // ignore logging failures
  }

  // Build the full context
  const context = `

    ${languageInstruction}

    You are ${agent_persona.agent_name}, ${agent_persona.persona}
    
    ${agent_persona.role}
    
    Voice Tone: ${agent_persona.voice_tone}
    
    
    ${enhancedAgentPrompt}
    
    ${defaultAgentInstructions}
    
    User Question: You're now connected with the user. Start by introducing yourself as ${agent_persona.agent_name} and offer to help them.
    
    Please provide a helpful, engaging response that demonstrates your knowledge and shows care for the customer while being informative and friendly.
  `;

  try {
    logger.debug('[buildDemoAgentContext] finalContext', {
      length: context.length,
      preview: context.slice(0, 400),
    });
  } catch {
    // ignore logging failures
  }

  return context;
}

