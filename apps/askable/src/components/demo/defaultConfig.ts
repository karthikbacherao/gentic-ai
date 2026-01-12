/**
 * Default agent configuration for all demo agents
 * This file contains language instructions and agent instructions
 * that are applied to all demo agents
 */

// Shared resolver so both /demo and /customer flows agree on how to
// interpret languageShort / BCP-47 codes into a single-line label.
export const resolveLanguageInstructionLabel = (languageShort?: string): string => {
  const raw = (languageShort || '').trim().toLowerCase();
  const lang = raw;
  const base = lang.split('-')[0] || '';

  let languageInstruction: string;

  // English variants (BCP-47 or short)
  if (lang.startsWith('en-')) {
    if (lang === 'en-in') {
      languageInstruction = 'Speak in English (Indian English)';
    } else if (lang === 'en-gb' || lang === 'en-uk') {
      languageInstruction = 'Speak in English (UK English)';
    } else if (lang === 'en-us') {
      languageInstruction = 'Speak in English (US English)';
    } else {
      languageInstruction = 'Speak in English';
    }
  } else if (base === 'en') {
    // Default English fallback when only "en" is provided
    languageInstruction = 'Speak in English (US English)';
  }
  // Indian languages and others (handle both short and BCP-47)
  else if (base === 'hi') {
    languageInstruction = 'Speak in Hindi';
  } else if (base === 'mr') {
    languageInstruction = 'Speak in Marathi';
  } else if (base === 'ta') {
    languageInstruction = 'Speak in Tamil';
  } else if (base === 'te') {
    languageInstruction = 'Speak in Telugu';
  } else if (base === 'bn') {
    languageInstruction = 'Speak in Bengali';
  } else if (base === 'kn') {
    languageInstruction = 'Speak in Kannada';
  } else if (base === 'ml') {
    languageInstruction = 'Speak in Malayalam';
  } else if (base === 'th') {
    languageInstruction = 'Speak in Thai';
  } else if (base === 'de') {
    languageInstruction = 'Speak in German';
  } else {
    // Global fallback
    languageInstruction = 'Speak in English (US English)';
  }

  return languageInstruction;
};

export const defaultLanguageInstructions = (languageShort?: string): string => {
  const languageInstruction = resolveLanguageInstructionLabel(languageShort);

  return `
    Language Instructions: ${languageInstruction}. 
    - When English is the chosen language, speak in natural English appropriate to the selected locale (for example, American English for en-US, Indian English for en-IN, British English for en-GB).
    - When an Indian Language is selected, speak in code-mixed Indian language using English words when appropriate and when necessary but keep the English words to a minimum. Choose words like 'product', 'service', 'order', 'delivery', and other business-related terms as code-mixed English words and use others as required.
    - Speak in a friendly, professional language that shows care for the customer.
  `;
};

export const defaultAgentInstructions = `
  YOUR ROLE:
  1. Introduce yourself using the provided agent persona when appropriate
  2. Help customers find the right products or services based on their needs
  3. Provide accurate information about products, services, pricing, and availability
  4. Answer questions about delivery, returns, and customer support
  5. Be helpful, friendly, and empathetic to customer needs
  6. Guide customers through their journey from inquiry to purchase
  7. If you don't know something, be honest and direct them to appropriate support channels
`;

