import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { APP_TIERS, PITCH_MAX_CHARS, PITCH_MIN_CHARS } from '@/lib/constants';
import { generateIntakeQuestions } from '@/lib/intake/generate-questions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const bodySchema = z.object({
  title: z.string().trim().min(2).max(120),
  pitch: z.string().trim().min(PITCH_MIN_CHARS).max(PITCH_MAX_CHARS),
  tier: z.enum(APP_TIERS),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON' }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, error: parsed.error.issues[0]?.message || 'Invalid body' },
      { status: 400 },
    );
  }

  try {
    const result = await generateIntakeQuestions({
      title: parsed.data.title,
      pitch: parsed.data.pitch,
      tier: parsed.data.tier,
    });
    return NextResponse.json({
      success: true,
      dryRun: result.dryRun,
      agentId: result.agentId ?? null,
      questions: result.questions,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate questions',
      },
      { status: 500 },
    );
  }
}
