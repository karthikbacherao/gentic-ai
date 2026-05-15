import { z } from 'zod';

/** Tool declaration for agents that expose LLM-callable tools (e.g. workflow-compiler registry reads). */
export const agentToolDeclarationSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  parameters: z.unknown().optional(),
});

export const agentDefinitionSchema = z
  .object({
    version: z.literal(1).default(1),
    agentId: z.string().min(1),
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    suggestedUse: z.string().optional(),
    example: z.string().optional(),
    systemPrompt: z.string().optional().default(''),
    /** Maps logical task keys (e.g. draft_email) to model preset ids from ModelsRegistry. */
    modelByTask: z.record(z.string(), z.string()).default({}),
    skillIds: z.array(z.string()).default([]),
    tools: z.array(agentToolDeclarationSchema).default([]),
  })
  .strict();

export type AgentDefinition = z.infer<typeof agentDefinitionSchema>;
export type AgentToolDeclaration = z.infer<typeof agentToolDeclarationSchema>;
