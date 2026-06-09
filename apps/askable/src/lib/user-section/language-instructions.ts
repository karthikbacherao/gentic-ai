/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * This file is proprietary and confidential. Unauthorized copying,
 * modification, distribution, or use of this file, via any medium, is
 * strictly prohibited without prior written permission from
 * Cogentic Cognitive Solutions Pvt Ltd.
 *
 * @module askable/user-section/language-instructions
 *
 * Language instruction text for the User Section tenant block.
 */

/**
 * Build language and tone instructions from a BCP-47 or short language code.
 *
 * @param language - Optional language code (e.g. `en-IN`, `hi`).
 * @returns Multi-line language instruction block for the prompt.
 */
export function buildLanguageInstructions(language?: string): string {
  const lang = (language || 'en').trim().toLowerCase();
  const base = lang.split('-')[0] || '';

  let languageInstruction: string;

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
    languageInstruction = 'Speak in English (US English)';
  } else if (base === 'hi') {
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
  } else if (base === 'de') {
    languageInstruction = 'Speak in German';
  } else if (base === 'th') {
    languageInstruction = 'Speak in Thai';
  } else {
    languageInstruction = 'Speak in English (US English)';
  }

  return [
    `Language Instructions: ${languageInstruction}.`,
    '- When English is the chosen language, speak in natural English appropriate to the selected locale.',
    '- When an Indian Language is selected, speak in code-mixed Indian language using English words when appropriate.',
    '- Speak in a friendly, professional language that shows care for the customer.',
  ].join('\n');
}
