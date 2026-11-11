import { z } from 'zod';
import { IDEATION_ARTIFACT_KEYS } from './keys';

export const ideationFrameworkIdSchema = z.enum([
  'unbundling_jtbd',
  'schlep_blindness',
  'tech_shift',
  'regulatory_shift',
  'value_chain_friction',
]);

export type IdeationFrameworkId = z.infer<typeof ideationFrameworkIdSchema>;

export const frameworkDraftSchema = z.object({
  selectedFramework: ideationFrameworkIdSchema.optional(),
  agentRecommendedFramework: ideationFrameworkIdSchema.optional(),
  secondaryRecommended: ideationFrameworkIdSchema.optional(),
  rationale: z.string().optional(),
});

export const frameworkLockedSchema = z.object({
  selectedFramework: ideationFrameworkIdSchema,
  agentRecommendedFramework: ideationFrameworkIdSchema,
  secondaryRecommended: ideationFrameworkIdSchema.optional(),
  recommendationAccepted: z.boolean(),
  rationale: z.string().min(1),
  activatedExplainerRef: z.string(),
  activatedPromptEngine: z.string(),
});

export type FrameworkDraft = z.infer<typeof frameworkDraftSchema>;
export type FrameworkLocked = z.infer<typeof frameworkLockedSchema>;

export function emptyFrameworkDraft(): FrameworkDraft {
  return {};
}

export const FRAMEWORK_ARTIFACT_KEY = IDEATION_ARTIFACT_KEYS.framework;
