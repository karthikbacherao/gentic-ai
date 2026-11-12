import { z } from 'zod';

export const citationTierSchema = z.enum(['t1', 't2', 't3', 't4']);
export const citationUsageSchema = z.enum([
  'sizing',
  'qualitative_trend',
  'sentiment_only',
]);

export const citationSchema = z.object({
  institution: z.string().min(1),
  title: z.string().min(1),
  year: z.number().int().optional(),
  url: z.string().url().optional(),
  tier: citationTierSchema,
  grounded: z.boolean(),
  toolResultId: z.string().optional(),
  usage: citationUsageSchema.default('sizing'),
  note: z.string().optional(),
});

export type MarketCitation = z.infer<typeof citationSchema>;
