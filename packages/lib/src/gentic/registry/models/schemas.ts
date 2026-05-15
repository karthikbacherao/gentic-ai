import { z } from 'zod';

export const modelPresetSpecSchema = z
  .object({
    provider: z.string().min(1),
    modelId: z.string().min(1),
    temperature: z.number().optional(),
    maxOutputTokens: z.number().optional(),
  })
  .strict();

export const modelsRegistryFileSchema = z
  .object({
    version: z.literal(1).default(1),
    /** Maps logical task keys to preset ids defined in `presets`. */
    taskDefaults: z.record(z.string(), z.string()).default({}),
    presets: z.record(z.string(), modelPresetSpecSchema),
  })
  .strict();

export type ModelPresetSpec = z.infer<typeof modelPresetSpecSchema>;
export type ModelsRegistryFile = z.infer<typeof modelsRegistryFileSchema>;
