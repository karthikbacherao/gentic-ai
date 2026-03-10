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

const logger = createLogger('internal-company-leads-generation');

export interface LeadsGenerationInput {
  tenantId: string;
  userId: string;
  criteria: string;
}

export interface GeneratedBusinessLead {
  name: string;
  website?: string;
  industry?: string;
  subIndustry?: string;
  country?: string;
  region?: string;
  city?: string;
  revenueMin?: number;
  revenueMax?: number;
  employeeCount?: number;
  notes?: string;
  [key: string]: any;
}

export interface LeadsGenerationResult {
  workflowId: string;
  businesses: GeneratedBusinessLead[];
}

function getGenAI(): GoogleGenAI {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  if (!apiKey) {
    throw new Error('GOOGLE_GENERATIVE_AI_API_KEY not configured');
  }
  return new GoogleGenAI({ apiKey });
}

function buildLeadsPrompt(criteria: string): string {
  return `
You are a B2B prospecting assistant for Askable (https://askable.gentic.in), a voice-led agentic automation platform.

Askable deploys intelligent voice AI on websites and phone lines to:
- Handle inbound customer support 24/7 across multiple Indian languages
- Qualify and route sales leads in real-time
- Run outbound and inbound sales/service workflows using natural conversations

Your task:
1. Interpret the following targeting criteria for ideal businesses:
   "${criteria}"
2. Identify a list of businesses that realistically match this description.
3. Focus on companies where:
   - They likely receive high inbound customer support or sales calls
   - Voice-led automation could reduce call center load or improve lead conversion
   - Online presence is strong enough to evaluate from publicly available information.

Return ONLY valid JSON in the following shape (no markdown, no extra text):
{
  "businesses": [
    {
      "name": "Business Name",
      "website": "https://example.com",
      "industry": "High-level industry (e.g. E-commerce, BFSI, Travel, Real Estate)",
      "subIndustry": "More specific vertical (e.g. Automotive E-commerce, D2C Skin Care)",
      "country": "Country",
      "region": "Region or state if relevant",
      "city": "City if relevant",
      "revenueMin": 10000000,
      "revenueMax": 20000000,
      "employeeCount": 250,
      "notes": "Why this business is a good fit for Askable, including any hints about support or sales volume"
    }
  ]
}

Rules:
- Prefer Indian and global companies that could benefit from voice-led AI on web and phone.
- Do NOT invent impossible values; if you are unsure about exact revenue or employees, approximate a believable range.
- Always include at least name and website for every business.
`;
}

function parseBusinessesFromModelResponse(text: string): GeneratedBusinessLead[] {
  try {
    // Prefer direct JSON parsing (for responseMimeType: 'application/json'),
    // but gracefully handle models that still wrap output in ```json fences.
    let jsonStr = text.trim();

    if (jsonStr.startsWith('```')) {
      const fencedMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (fencedMatch && fencedMatch[1]) {
        jsonStr = fencedMatch[1].trim();
      }
    }

    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed)) {
      return parsed as GeneratedBusinessLead[];
    }
    if (Array.isArray(parsed?.businesses)) {
      return parsed.businesses as GeneratedBusinessLead[];
    }
    return [];
  } catch (error) {
    logger.error('Failed to parse businesses JSON from model response', {
      error: error instanceof Error ? error.message : String(error),
      textSnippet: text.slice(0, 500),
    });
    return [];
  }
}

/**
 * Step 1: Run Gemini to generate a list of businesses that match the criteria.
 */
export async function runLeadsGenerationWorkflow(
  input: LeadsGenerationInput
): Promise<LeadsGenerationResult> {
  const workflow = await createWorkflow({
    tenantId: input.tenantId,
    userId: input.userId,
    title: 'Leads Generation',
    description: `Generate businesses matching: ${input.criteria}`,
    type: 'internal-company-leads-generation',
    config: {
      criteria: input.criteria,
    },
  });

  const step = await createWorkflowStep(
    workflow.id,
    {
      stepId: 'generate-businesses',
      title: 'Generate business leads',
      description: 'Use Gemini to discover businesses that match the targeting criteria.',
      order: 1,
    },
    input.userId
  );

  await updateWorkflowStepStatus(step.id, WorkflowStepStatus.RUNNING);
  await addWorkflowUpdate(
    workflow.id,
    input.userId,
    WorkflowUpdateType.INFO,
    `Running leads generation for criteria: "${input.criteria}"`,
    step.id
  );

  try {
    const genAI = getGenAI();
    const prompt = buildLeadsPrompt(input.criteria);

    const { modelId, generationConfig } = WORKFLOW_AI_CONFIG.leadsGeneration;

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

    const businesses = parseBusinessesFromModelResponse(responseText);

    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.COMPLETED, {
      businesses,
    });

    await addWorkflowUpdate(
      workflow.id,
      input.userId,
      WorkflowUpdateType.SUCCESS,
      `Generated ${businesses.length} business leads.`,
      step.id
    );

    await updateWorkflowStatus(workflow.id, WorkflowStatus.COMPLETED, {
      businesses,
    });

    return {
      workflowId: workflow.id,
      businesses,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await updateWorkflowStepStatus(step.id, WorkflowStepStatus.FAILED, undefined, message);
    await addWorkflowUpdate(
      workflow.id,
      input.userId,
      WorkflowUpdateType.ERROR,
      `Leads generation failed: ${message}`,
      step.id
    );
    await updateWorkflowStatus(workflow.id, WorkflowStatus.FAILED, {
      error: message,
    });
    throw error;
  }
}

export interface SaveBusinessLeadsInput {
  tenantId: string;
  userId: string;
  criteria: string;
  businesses: GeneratedBusinessLead[];
}

/**
 * Persist selected businesses into the ask-cd-business-leads table.
 */
export async function saveBusinessLeads(input: SaveBusinessLeadsInput): Promise<any[]> {
  if (!input.businesses.length) return [];

  const created = await prisma.$transaction(
    input.businesses.map((b) =>
      prisma.askCdBusinessLead.create({
        data: {
          tenantId: input.tenantId,
          userId: input.userId,
          criteria: input.criteria,
          name: b.name,
          website: b.website,
          industry: b.industry,
          subIndustry: b.subIndustry,
          country: b.country,
          region: b.region,
          city: b.city,
          revenueMin:
            typeof b.revenueMin === 'number' ? BigInt(b.revenueMin) : null,
          revenueMax:
            typeof b.revenueMax === 'number' ? BigInt(b.revenueMax) : null,
          employeeCount: b.employeeCount ?? null,
          rawData: b as any,
          status: 'new',
          source: 'leads-generation',
        },
      })
    )
  );

  return created;
}

export interface GeneratePeopleForBusinessesInput {
  tenantId: string;
  userId: string;
  businessLeadIds: string[];
}

/**
 * Step 2: For a list of saved business leads, ask Gemini to identify
 * relevant contacts (e.g. Heads of Growth, Marketing, CX, Sales) and
 * store them in ask-cd-person-leads.
 */
export async function generatePeopleForBusinessLeads(
  input: GeneratePeopleForBusinessesInput
): Promise<any[]> {
  if (!input.businessLeadIds.length) return [];

  const businesses = await prisma.askCdBusinessLead.findMany({
    where: { id: { in: input.businessLeadIds } },
  });

  if (!businesses.length) return [];

  const genAI = getGenAI();

  const context = businesses
    .map(
      (b, index) =>
        `${index + 1}. ${b.name}${b.website ? ` (${b.website})` : ''}${
          b.industry ? ` – ${b.industry}` : ''
        }`
    )
    .join('\n');

  const prompt = `
You are a B2B prospecting assistant for Askable (https://askable.gentic.in).

Askable provides voice-led agentic automation that:
- Handles inbound customer support and sales calls 24/7
- Qualifies and routes leads on web and phone
- Supports multiple Indian languages for sales and support.

We have the following businesses saved as leads:
${context}

For EACH business, identify 1–3 of the most relevant decision makers to contact
for a demo of Askable. Include email, phone number details for each contact Prioritize roles like:
- Head of Growth, VP Growth, Growth Lead
- VP Marketing, Head of Marketing, CMO
- VP Sales, Head of Sales, Revenue Operations
- Head of Customer Experience, Head of Customer Support, Contact Center Lead

Return ONLY valid JSON in this exact shape:
{
  "contacts": [
    {
      "businessName": "Business Name",
      "fullName": "Person Name",
      "roleTitle": "Job title",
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

Rules:
- If you cannot find a specific email or phone number, leave those fields null.
- Do NOT invent impossible URLs; when unsure, omit or approximate carefully.
- Always associate each contact with the correct businessName.
`;

  const { modelId, generationConfig } = WORKFLOW_AI_CONFIG.peopleGeneration;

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

  let contacts: any[] = [];
  try {
    let jsonStr = responseText.trim();

    if (jsonStr.startsWith('```')) {
      const fencedMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)```/);
      if (fencedMatch && fencedMatch[1]) {
        jsonStr = fencedMatch[1].trim();
      }
    }

    const parsed = JSON.parse(jsonStr);
    if (Array.isArray(parsed?.contacts)) {
      contacts = parsed.contacts;
    }
  } catch (error) {
    logger.error('Failed to parse people contacts JSON from model response', {
      error: error instanceof Error ? error.message : String(error),
      textSnippet: responseText.slice(0, 500),
    });
    return [];
  }

  if (!contacts.length) return [];

  // Map contacts back to business leads by name (best-effort).
  const businessByName = new Map<string, (typeof businesses)[number]>();
  for (const b of businesses) {
    businessByName.set(b.name.toLowerCase(), b);
  }

  const createdPeople = await prisma.$transaction(
    contacts
      .map((c) => {
        const businessName = (c.businessName || '').toString().toLowerCase();
        const business = businessByName.get(businessName);
        if (!business) return null;

        return prisma.askCdPersonLead.create({
          data: {
            tenantId: input.tenantId,
            userId: input.userId,
            businessLeadId: business.id,
            fullName: c.fullName || c.name || 'Unknown',
            firstName: c.firstName || null,
            lastName: c.lastName || null,
            roleTitle: c.roleTitle || null,
            seniority: c.seniority || null,
            department: c.department || null,
            email: c.email || null,
            phoneNumber: c.phoneNumber || null,
            linkedinUrl: c.linkedinUrl || null,
            twitterHandle: c.twitterHandle || null,
            relevanceReason: c.relevanceReason || null,
            rawData: c,
            status: 'new',
          },
        });
      })
      .filter(Boolean) as any
  );

  const createdIds = createdPeople.map((p) => p.id);

  const peopleWithBusiness = await prisma.askCdPersonLead.findMany({
    where: { id: { in: createdIds } },
    include: { businessLead: true },
  });
  return peopleWithBusiness;
}


