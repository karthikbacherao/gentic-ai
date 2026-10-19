import { NextRequest, NextResponse } from 'next/server';
import { resolveStudioContext } from '@/lib/auth/context';
import { syncRunningAgentRuns } from '@/lib/pipeline/orchestrator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ projectId: string }> };

/** Poll Cursor for an in-flight Cloud Agent and finalize the pipeline stage when done. */
export async function GET(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const context = resolveStudioContext(request);
  try {
    const result = await syncRunningAgentRuns(context, projectId);
    return NextResponse.json({
      success: true,
      project: result.project,
      message: result.message,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync agent status',
      },
      { status: 500 },
    );
  }
}
