import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveStudioContext } from '@/lib/auth/context';
import { APP_TIERS, PITCH_MAX_CHARS, PITCH_MIN_CHARS, slugToPgSchema, slugifyTitle } from '@/lib/constants';
import { getDatabaseService } from '@/lib/db';
import { computeNextRsiRunAt, defaultRsiTimezone } from '@/lib/rsi/schedule';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const createSchema = z.object({
  title: z.string().trim().min(2).max(120),
  pitch: z.string().trim().min(PITCH_MIN_CHARS).max(PITCH_MAX_CHARS),
  tier: z.enum(APP_TIERS),
  slug: z.string().trim().min(2).max(48).optional(),
  recursiveSelfImprovement: z.boolean().optional(),
  rsiTimezone: z.string().trim().min(1).max(64).optional(),
  questionnaire: z
    .array(
      z.object({
        id: z.string(),
        prompt: z.string(),
        selection: z.enum(['single', 'multiple']).optional(),
        choices: z.array(z.object({ id: z.string(), label: z.string() })).min(3).max(3),
        freeFormHint: z.string().optional(),
      }),
    )
    .optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string(),
        choiceId: z.string().nullable().optional(),
        choiceIds: z.array(z.string()).optional(),
        freeText: z.string().nullable().optional(),
      }),
    )
    .optional(),
});

export async function GET(request: NextRequest) {
  const context = resolveStudioContext(request);
  const db = getDatabaseService();
  const result = await db.listProjects(context);
  return NextResponse.json({ success: true, projects: result.data || [] });
}

export async function POST(request: NextRequest) {
  const context = resolveStudioContext(request);
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON' }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || 'Invalid body' },
      { status: 400 },
    );
  }

  const slug = parsed.data.slug || slugifyTitle(parsed.data.title);
  const pgSchema = slugToPgSchema(slug);
  const db = getDatabaseService();
  const rsiEnabled = Boolean(parsed.data.recursiveSelfImprovement);
  const rsiTimezone = parsed.data.rsiTimezone?.trim() || defaultRsiTimezone();
  const created = await db.createProject(context, {
    title: parsed.data.title,
    pitch: parsed.data.pitch,
    tier: parsed.data.tier,
    slug,
    pgSchema,
    recursiveSelfImprovement: rsiEnabled,
    rsiTimezone,
  });
  if (!created.success || !created.data) {
    return NextResponse.json({ success: false, error: created.error }, { status: 409 });
  }

  if (rsiEnabled) {
    await db.updateProject(context, created.data.id, {
      rsiStatus: 'idle',
      rsiNextRunAt: computeNextRsiRunAt(new Date(), rsiTimezone).toISOString(),
    });
    created.data = {
      ...created.data,
      rsiStatus: 'idle',
      rsiNextRunAt: computeNextRsiRunAt(new Date(), rsiTimezone).toISOString(),
    };
  }

  if (parsed.data.questionnaire?.length) {
    await db.upsertArtifact(context, created.data.id, {
      kind: 'intake_questionnaire',
      path: 'docs/product/intake-questionnaire.json',
      content: JSON.stringify(
        {
          title: parsed.data.title,
          pitch: parsed.data.pitch,
          tier: parsed.data.tier,
          questions: parsed.data.questionnaire,
        },
        null,
        2,
      ),
    });
  }

  if (parsed.data.answers?.length) {
    await db.saveAnswers(
      context,
      created.data.id,
      parsed.data.answers.map((a) => ({
        questionId: a.questionId,
        choiceId: a.choiceId ?? null,
        choiceIds: a.choiceIds,
        freeText: a.freeText ?? null,
      })),
    );
  }

  return NextResponse.json({ success: true, project: created.data }, { status: 201 });
}
