import { z } from 'zod';

export const backgroundOptions = [
  'Technical',
  'Domain Insider',
  'Growth',
  'Serial Founder',
] as const;

export const stageOptions = [
  'Ideation',
  'Validating Problem',
  'Building MVP',
  'Post-Launch',
] as const;

export const bottleneckOptions = [
  'Customer Interviews',
  'Scope Creep',
  'Finding Initial Users',
  'Technical Execution',
  'Fundraising / Capital',
  'Other',
] as const;

export const emailCaptureSchema = z.object({
  email: z.string().trim().email(),
  sessionId: z.string().trim().min(8).max(128).optional().nullable(),
  source: z.string().trim().max(128).optional().nullable(),
  metadata: z.record(z.unknown()).optional().nullable(),
});

export const surveySchema = z.object({
  email: z.string().trim().email(),
  background: z.enum(backgroundOptions),
  stage: z.enum(stageOptions),
  bottleneck: z.enum(bottleneckOptions),
  sessionId: z.string().trim().min(8).max(128).optional().nullable(),
  metadata: z.record(z.unknown()).optional().nullable(),
});

export const eventSchema = z.object({
  eventType: z.enum([
    'page_view',
    'cta_click',
    'email_submit',
    'survey_step',
    'survey_complete',
    'section_view',
  ]),
  eventName: z.string().trim().min(1).max(128),
  sessionId: z.string().trim().min(8).max(128).optional().nullable(),
  path: z.string().trim().max(512).optional().nullable(),
  referrer: z.string().trim().max(1024).optional().nullable(),
  properties: z.record(z.unknown()).optional().nullable(),
});

export type EmailCapturePayload = z.infer<typeof emailCaptureSchema>;
export type SurveyPayload = z.infer<typeof surveySchema>;
export type EventPayload = z.infer<typeof eventSchema>;
