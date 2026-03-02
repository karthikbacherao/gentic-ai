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

const logger = createLogger('internal-company-lead-enrichment');

export interface LeadEnrichmentInput {
  tenantId: string;
  userId: string;
  freeForm: string;
}

export interface LeadEnrichmentResult {
  workflowId: string;
  business: any | null;
  contacts: any[];
}

function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');
  }
  return new GoogleGenAI({ apiKey });
}

function buildEnrichmentPrompt(freeForm: string): string {
  return `
You are a B2B lead enrichment assistant for Askable (https://askable.gentic.in), a voice-led agentic automation platform for Sales and Customer Support.

Input:
${freeForm}

Your task:
1. Infer as much as you can about the business and the key decision makers from the free-form text above.
2. If only an email is provided, try to infer the business and person behind it.

Return ONLY valid JSON in this exact shape (no markdown, no extra text):
{
  "business": {
    "name": "Business Name",
    "website": "https://example.com",
    "industry": "High-level industry",
    "subIndustry": "More specific vertical",
    "country": "Country",
    "region": "Region or state",
    "city": "City",
    "revenueMin": 1000000,
    "revenueMax": 5000000,
    "employeeCount": 50,
    "notes": "Any extra context that is useful for sales and support automation"
  },
  "contacts": [
    {
      "fullName": "Person Name",
      "roleTitle": "Job Title",
      "seniority": "VP / Head / Director / Manager / C-level",
      "department": "Growth / Marketing / Sales / CX / Support / Other",
      "email": "person@example.com",
      "phoneNumber": "+91...",
      "linkedinUrl": "https://www.linkedin.com/in/...",
      "relevanceReason": "Why this person is a good fit to contact about Askable",
      "notes": "Any extra context used to infer this contact"
    }
  ]
}
`;
}

export async function runLeadEnrichmentWorkflow(
  input: LeadEnrichmentInput
): Promise<LeadEnrichmentResult> {
  const workflow = await createWorkflow({
    tenantId: input.tenantId,
    userId: input.userId,
    title: 'Lead Enrichment',
    description: 'Enrich free-form lead input into structured business and contact data.',
    type: 'internal-company-lead-enrichment',
    config: {
      freeForm: input.freeForm,
    },
  });

  const step = await createWorkflowStep(
    workflow.id,
    {
      stepId: 'enrich-lead',
      title: 'Enrich lead data',
      description: 'Use Gemini to enrich free-form input into business and contact records.',
      order: 1,
    },
    input.userId
  );

  await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
  await addWorkflowUpdate(
    workflow.id,
    input.userId,
    WorkflowUpdateType.INFO,
    'Running lead enrichment...',
    step.id
  );

  try {
    const genAI = getGenAI();
    const prompt = buildEnrichmentPrompt(input.freeForm);
    const { modelId, generationConfig } = WORKFLOW_AI_CONFIG.leadEnrichment;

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

    let parsed: any = {};
    try {
      let jsonStr = responseText.trim();
      if (jsonStr.startsWith('```')) {
        const fencedMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (fencedMatch && fencedMatch[1]) {
          jsonStr = fencedMatch[1].trim();
        }
      }
      parsed = JSON.parse(jsonStr);
    } catch (err) {
      logger.error('Failed to parse lead enrichment JSON', {
        error: err instanceof Error ? err.message : String(err),
        textSnippet: responseText.slice(0, 500),
      });
      throw err;
    }

    const business = parsed.business || null;
    const contacts: any[] = Array.isArray(parsed.contacts) ? parsed.contacts : [];

    let businessRecord: any | null = null;

    if (business && business.name) {
      businessRecord = await prisma.askCdBusinessLead.upsert({
        where: {
          // best-effort unique key on name + website for this tenant/user
          id: business.id || undefined,
        },
        create: {
          tenantId: input.tenantId,
          userId: input.userId,
          criteria: 'lead-enrichment',
          name: business.name,
          website: business.website || null,
          industry: business.industry || null,
          subIndustry: business.subIndustry || null,
          country: business.country || null,
          region: business.region || null,
          city: business.city || null,
          revenueMin: business.revenueMin ?? null,
          revenueMax: business.revenueMax ?? null,
          employeeCount: business.employeeCount ?? null,
          rawData: business,
          status: 'enriched',
          source: 'lead-enrichment',
        },
        update: {
          website: business.website || null,
          industry: business.industry || null,
          subIndustry: business.subIndustry || null,
          country: business.country || null,
          region: business.region || null,
          city: business.city || null,
          revenueMin: business.revenueMin ?? null,
          revenueMax: business.revenueMax ?? null,
          employeeCount: business.employeeCount ?? null,
          rawData: business,
          status: 'enriched',
        },
      });
    }

    const contactRecords: any[] = [];

    for (const c of contacts) {
      if (!c.email && !c.fullName) continue;

      const fullName: string = c.fullName || c.name || '';
      const [firstName, ...rest] = fullName.split(' ');
      const lastName = rest.join(' ') || undefined;

      const person = await prisma.askCdPersonLead.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          businessLeadId: businessRecord?.id || undefined,
          fullName: fullName || 'Unknown',
          firstName: firstName || null,
          lastName: lastName || null,
          roleTitle: c.roleTitle || null,
          seniority: c.seniority || null,
          department: c.department || null,
          email: c.email || null,
          phoneNumber: c.phoneNumber || null,
          linkedinUrl: c.linkedinUrl || null,
          twitterHandle: c.twitterHandle || null,
          relevanceReason: c.relevanceReason || null,
          rawData: c,
          status: 'enriched',
        },
      });

      contactRecords.push(person);
    }

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      business: businessRecord,
      contacts: contactRecords,
    });

    await addWorkflowUpdate(
      workflow.id,
      input.userId,
      WorkflowUpdateType.SUCCESS,
      `Lead enrichment completed with ${contactRecords.length} contact(s).`,
      step.id
    );

    await updateWorkflowStatus(workflow.id, WorkflowStatus.COMPLETED, {
      business: businessRecord,
      contacts: contactRecords,
    });

    return {
      workflowId: workflow.id,
      business: businessRecord,
      contacts: contactRecords,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, message);
    await addWorkflowUpdate(
      workflow.id,
      input.userId,
      WorkflowUpdateType.ERROR,
      `Lead enrichment failed: ${message}`,
      step.id
    );
    await updateWorkflowStatus(workflow.id, WorkflowStatus.FAILED, {
      error: message,
    });
    throw error;
  }
}

