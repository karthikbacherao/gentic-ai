import { NextRequest, NextResponse } from 'next/server';
import { resolveStudioContext } from '@/lib/auth/context';
import { getDatabaseService } from '@/lib/db';
import { syncProjectPublish } from '@/lib/pipeline/orchestrator';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ projectId: string }> };

/** Poll Vercel deployment progress for an in-flight publish. */
export async function GET(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const context = resolveStudioContext(request);
  try {
    const db = getDatabaseService();
    const project = await db.getProject(context, projectId);
    if (!project.success || !project.data) {
      return NextResponse.json({ success: false, error: project.error }, { status: 404 });
    }
    const result = await syncProjectPublish(project.data);
    return NextResponse.json({
      success: true,
      project: result.project,
      message: result.message,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to sync deployment',
      },
      { status: 500 },
    );
  }
}
