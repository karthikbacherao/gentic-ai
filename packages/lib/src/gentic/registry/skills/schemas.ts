import { z } from 'zod';

export const skillToolRefSchema = z
  .object({
    toolId: z.string().min(1),
    inputSchemaRef: z.string().optional(),
    safetyTier: z.string().optional(),
  })
  .strict();

export const skillDefinitionSchema = z
  .object({
    version: z.literal(1).default(1),
    skillId: z.string().min(1),
    name: z.string().min(1).optional(),
    description: z.string().optional(),
    /** Instruction-only skill: text the agent should follow when this skill is active. */
    instructions: z.string().optional(),
    /** Tool-backed skill: invokes a named tool with optional schema ref. */
    tool: skillToolRefSchema.optional(),
  })
  .strict();

export type SkillDefinition = z.infer<typeof skillDefinitionSchema>;
export type SkillToolRef = z.infer<typeof skillToolRefSchema>;
