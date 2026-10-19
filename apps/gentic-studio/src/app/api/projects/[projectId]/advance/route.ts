import { NextRequest, NextResponse } from 'next/server';
import { resolveStudioContext } from '@/lib/auth/context';
import { advancePipeline } from '@/lib/pipeline/orchestrator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ projectId: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const context = resolveStudioContext(request);
  try {
    const result = await advancePipeline(context, projectId);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Pipeline failed' },
      { status: 500 },
    );
  }
}
