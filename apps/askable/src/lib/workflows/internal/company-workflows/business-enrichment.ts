/**
 * Business Enrichment workflow: deeply enrich target accounts with
 * configurable questions and signals. Sales/marketing can edit the
 * config below to change what we ask the model to answer.
 */

import { GoogleGenAI } from '@google/genai';
import prisma from '@repo/database';
import {
  createWorkflow,
  createWorkflowStep,
  updateWorkflowStatus,
  updateWorkflowStepStatus,
  addWorkflowUpdate,
  WorkflowStatus,
  WorkflowStepStatus,
  WorkflowUpdateType,
} from '@/lib/workflow/workflow-manager';
import { createLogger } from '@/lib/utils/logger';
import { WORKFLOW_AI_CONFIG } from '@/lib/config/ai-workflows';

const logger = createLogger('internal-company-business-enrichment');

// -----------------------------------------------------------------------------
// Config: editable by sales/marketing. Add/remove questions and signals as needed.
// -----------------------------------------------------------------------------

export const BUSINESS_ENRICHMENT_CONFIG = {
  /** High-level topics to cover (basic business details, size, category, industry, etc.) */
  basicTopics: [
    'Basic business details',
    'Size (revenue, employees, scale)',
    'Category and industry',
    'Sub-industry or vertical',
  ],

  /** Contact info to try to find (company-level email and phone) */
  contactInfoTopics: [
    'Business / company email address (e.g. info@, hello@, support@)',
    'Main phone number(s) or contact number for the business',
  ],

  /** Questions the model must answer about Askable relevance and use cases */
  questions: [
    'Why would Askable be relevant to this business?',
    'What are a few specific use cases where this business would find Askable relevant?',
    'Would product detailing with voice AI improve outcomes for this business?',
    'Would voice-led sales outreach be interesting to this business?',
    'What kind of pain points would this business likely have which can be solved by Askable?',
    'Primary use case for Askable for this business.',
    'Secondary use case for Askable for this business.',
  ],

  /** Signals to research and track (recent news, hiring, reviews, etc.) */
  signals: [
    'Anything important the business accomplished in the past month?',
    'Significant news about the business in the past month?',
    'Did this business hire customer service professionals recently?',
    'Are there any customer service / support job reqs open?',
    'Are there any negative reviews about customer support about this business?',
    'Any other important signals which would be relevant to Askable (https://askable.gentic.in)?'
  ],
} as const;

export interface BusinessEnrichmentInput {
  tenantId: string;
  userId: string;
  businessLeadIds: string[];
}

export interface BusinessEnrichmentResult {
  workflowId: string;
  enriched: { businessId: string; businessName: string; enrichmentData: any }[];
}

function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');
  }
  return new GoogleGenAI({ apiKey });
}

function buildEnrichmentPrompt(business: {
  name: string;
  website?: string | null;
  industry?: string | null;
  subIndustry?: string | null;
  country?: string | null;
  revenueMin?: number | bigint | null;
  revenueMax?: number | bigint | null;
  employeeCount?: number | null;
  [key: string]: any;
}): string {
  const cfg = BUSINESS_ENRICHMENT_CONFIG;
  const revMin = business.revenueMin != null ? String(business.revenueMin) : '?';
  const revMax = business.revenueMax != null ? String(business.revenueMax) : '?';
  const businessContext = [
    `Name: ${business.name}`,
    business.website ? `Website: ${business.website}` : null,
    business.industry ? `Industry: ${business.industry}` : null,
    business.subIndustry ? `Sub-industry: ${business.subIndustry}` : null,
    business.country ? `Country: ${business.country}` : null,
    business.revenueMin != null || business.revenueMax != null
      ? `Revenue range: ${revMin} - ${revMax}`
      : null,
    business.employeeCount != null
      ? `Employee count: ${business.employeeCount}`
      : null,
  ]
    .filter(Boolean)
    .join('\n');

  const questionsBlock = cfg.questions
    .map((q, i) => `${i + 1}. ${q}`)
    .join('\n');
  const signalsBlock = cfg.signals
    .map((s, i) => `- ${s}`)
    .join('\n');

  return `You are a B2B research assistant for Askable (https://askable.gentic.in), a voice-led agentic automation platform for Sales and Customer Support.

Business to enrich:
${businessContext}

Your task:
1. Use the basic topics below to summarize or refine business details (size, category, industry) if you can infer more from public information.
2. Try to find company-level contact info: business email address and main phone number(s) from the website or public sources.
3. Answer each of the following questions concisely but specifically for this business.
4. Research and report on each of the signals below (use "Unknown" or "None found" if you cannot determine).

Important accuracy rules:
- All answers must be factual and grounded in the available information. Do NOT guess or hallucinate details.
- For contact details (email, phone), only return values you are confident are correct and belong to the business. If you are unsure, set the field to null or use "not found".
- If you cannot confidently answer a question or signal, say "Unknown" or "None found" rather than making something up.

Basic topics to cover:
${cfg.basicTopics.map((t) => `- ${t}`).join('\n')}

Contact info to find (use null if not found):
${cfg.contactInfoTopics.map((t) => `- ${t}`).join('\n')}

Questions to answer:
${questionsBlock}

Signals to track:
${signalsBlock}

Return ONLY valid JSON in this exact shape (no markdown, no extra text):
{
  "basicDetails": {
    "summary": "Short paragraph on business size, category, industry",
    "size": "e.g. SMB / Mid-market / Enterprise",
    "category": "e.g. E-commerce, BFSI, SaaS",
    "industry": "string",
    "subIndustry": "string or null"
  },
  "contactInfo": {
    "companyEmail": "e.g. info@company.com or null if not found",
    "companyPhone": "e.g. +91 1234567890 or null if not found"
  },
  "questions": [
    { "question": "exact question text", "answer": "concise answer for this business" }
  ],
  "signals": [
    { "signal": "exact signal text", "finding": "what you found or Unknown" }
  ],
  "primaryUseCase": "string",
  "secondaryUseCase": "string"
}
`;
}

export async function runBusinessEnrichmentWorkflow(
  input: BusinessEnrichmentInput
): Promise<BusinessEnrichmentResult> {
  if (!input.businessLeadIds.length) {
    throw new Error('businessLeadIds is required and must not be empty');
  }

  const workflow = await createWorkflow({
    tenantId: input.tenantId,
    userId: input.userId,
    title: 'Business Enrichment',
    description: `Enrich ${input.businessLeadIds.length} business account(s) with configured questions and signals.`,
    type: 'internal-company-business-enrichment',
    config: {
      businessLeadIds: input.businessLeadIds,
    },
  });

  const step = await createWorkflowStep(
    workflow.id,
    {
      stepId: 'enrich-businesses',
      title: 'Enrich businesses',
      description:
        'Use AI to answer configured questions and signals for each business.',
      order: 1,
    },
    input.userId
  );

  await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
  await addWorkflowUpdate(
    workflow.id,
    input.userId,
    WorkflowUpdateType.INFO,
    `Starting business enrichment for ${input.businessLeadIds.length} business(es)...`,
    step.id
  );

  const businesses = await prisma.askCdBusinessLead.findMany({
    where: {
      id: { in: input.businessLeadIds },
      tenantId: input.tenantId,
    },
  });

  const enriched: {
    businessId: string;
    businessName: string;
    enrichmentData: any;
  }[] = [];
  const genAI = getGenAI();
  const { modelId, generationConfig } =
    WORKFLOW_AI_CONFIG.businessEnrichment;

  for (const business of businesses) {
    try {
      const prompt = buildEnrichmentPrompt(business);
      const result = await genAI.models.generateContent({
        model: modelId,
        contents: prompt,
        generationConfig,
      } as any);

      const responseText =
        (result as any)?.outputText ||
        (result as any)?.candidates?.[0]?.content?.parts
          ?.map((p: any) => p?.text)
          .filter(Boolean)
          .join('\n') ||
        '';

      let enrichmentData: any = {};
      try {
        let jsonStr = responseText.trim();
        if (jsonStr.startsWith('```')) {
          const fencedMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
          if (fencedMatch && fencedMatch[1]) {
            jsonStr = fencedMatch[1].trim();
          }
        }
        enrichmentData = JSON.parse(jsonStr);
      } catch (err) {
        logger.error('Failed to parse business enrichment JSON', {
          businessId: business.id,
          error: err instanceof Error ? err.message : String(err),
          textSnippet: responseText.slice(0, 500),
        });
        await addWorkflowUpdate(
          workflow.id,
          input.userId,
          WorkflowUpdateType.ERROR,
          `Failed to parse enrichment for ${business.name}: ${err instanceof Error ? err.message : String(err)}`,
          step.id
        );
        continue;
      }

      const contactInfo = enrichmentData?.contactInfo;
      const companyEmail =
        typeof contactInfo?.companyEmail === 'string' && contactInfo.companyEmail.trim()
          ? contactInfo.companyEmail.trim()
          : null;
      const companyPhone =
        typeof contactInfo?.companyPhone === 'string' && contactInfo.companyPhone.trim()
          ? contactInfo.companyPhone.trim()
          : null;

      await prisma.askCdBusinessLead.update({
        where: { id: business.id },
        data: {
          enrichmentData,
          status: 'enriched',
          ...(companyEmail != null && { companyEmail }),
          ...(companyPhone != null && { companyPhone }),
        },
      });

      enriched.push({
        businessId: business.id,
        businessName: business.name,
        enrichmentData,
      });
      await addWorkflowUpdate(
        workflow.id,
        input.userId,
        WorkflowUpdateType.PROGRESS,
        `Enriched: ${business.name}`,
        step.id
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error('Business enrichment failed for one account', {
        businessId: business.id,
        error: message,
      });
      await addWorkflowUpdate(
        workflow.id,
        input.userId,
        WorkflowUpdateType.ERROR,
        `Failed to enrich ${business.name}: ${message}`,
        step.id
      );
    }
  }

  await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
    enrichedCount: enriched.length,
    totalRequested: input.businessLeadIds.length,
  });
  await addWorkflowUpdate(
    workflow.id,
    input.userId,
    WorkflowUpdateType.SUCCESS,
    `Business enrichment completed for ${enriched.length} of ${input.businessLeadIds.length} business(es).`,
    step.id
  );
  await updateWorkflowStatus(workflow.id, WorkflowStatus.COMPLETED, {
    enriched,
  });

  return {
    workflowId: workflow.id,
    enriched,
  };
}
