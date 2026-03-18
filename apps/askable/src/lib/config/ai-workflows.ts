// Centralized AI configuration for internal company workflows
// (leads-generation, people-generation, email workflows, etc.)
//
// Update these settings to tune model, temperature, and other generation
// parameters without changing each workflow file.
//
// ENV overrides:
// - ASKABLE_WORKFLOW_LEADS_MODEL_ID
// - ASKABLE_WORKFLOW_LEADS_TEMPERATURE
// - ASKABLE_WORKFLOW_PEOPLE_MODEL_ID
// - ASKABLE_WORKFLOW_PEOPLE_TEMPERATURE

function toNumberOrDefault(value: string | undefined, fallback: number): number {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

const DEFAULT_LEADS_MODEL_ID = 'gemini-3-flash-preview';
const DEFAULT_PEOPLE_MODEL_ID = 'gemini-3-flash-preview';

export const WORKFLOW_AI_CONFIG = {
  leadsGeneration: {
    modelId:
      process.env.ASKABLE_WORKFLOW_LEADS_MODEL_ID ||
      DEFAULT_LEADS_MODEL_ID,
    generationConfig: {
      temperature: toNumberOrDefault(
        process.env.ASKABLE_WORKFLOW_LEADS_TEMPERATURE,
        1
      ),
      topP: 0.95,
      topK: 40,
      thinkingConfig: {
        thinkingLevel: 'HIGH',
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
        {
          category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
      ],
    },
  },
  peopleGeneration: {
    modelId:
      process.env.ASKABLE_WORKFLOW_PEOPLE_MODEL_ID ||
      DEFAULT_PEOPLE_MODEL_ID,
    generationConfig: {
      // Match desired Gemini 3 Flash config for people generation
      temperature: toNumberOrDefault(
        process.env.ASKABLE_WORKFLOW_PEOPLE_TEMPERATURE,
        1
      ),
      topP: 0.95,
      topK: 40,
      thinkingConfig: {
        thinkingLevel: 'HIGH',
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
        {
          category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
      ],
    },
  },
  leadEnrichment: {
    modelId:
      process.env.ASKABLE_WORKFLOW_LEADS_MODEL_ID ||
      DEFAULT_LEADS_MODEL_ID,
    generationConfig: {
      temperature: toNumberOrDefault(
        process.env.ASKABLE_WORKFLOW_LEAD_ENRICHMENT_TEMPERATURE,
       0.2 
      ),
      topP: 0.95,
      topK: 40,
      thinkingConfig: {
        thinkingLevel: 'HIGH',
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
        {
          category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
      ],
    },
    tools: [
      {
        googleSearch: {} 
      }
    ]
  },
  businessEnrichment: {
    modelId:
      process.env.ASKABLE_WORKFLOW_PEOPLE_MODEL_ID ||
      DEFAULT_PEOPLE_MODEL_ID,
    generationConfig: {
      // Match desired Gemini 3 Flash config for people generation
      temperature: toNumberOrDefault(
        process.env.ASKABLE_WORKFLOW_BUSINESS_ENRICHMENT_TEMPERATURE,
        1
      ),
      topP: 0.95,
      topK: 40,
      thinkingConfig: {
        thinkingLevel: 'HIGH',
      },
      safetySettings: [
        { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
        { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
        {
          category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
        {
          category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
          threshold: 'BLOCK_ONLY_HIGH',
        },
      ],
    },
  },
} as const;

