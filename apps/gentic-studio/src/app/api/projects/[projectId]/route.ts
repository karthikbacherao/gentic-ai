import { NextRequest, NextResponse } from 'next/server';
import { resolveStudioContext } from '@/lib/auth/context';
import { getDatabaseService } from '@/lib/db';
import { isDryRun } from '@/lib/db/config';
import { syncProjectPublish } from '@/lib/pipeline/orchestrator';
import { syncInFlightRsiCycle } from '@/lib/rsi/cycle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ projectId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const context = resolveStudioContext(request);
  const db = getDatabaseService();
  let project = await db.getProject(context, projectId);
  if (!project.success || !project.data) {
    return NextResponse.json({ success: false, error: project.error }, { status: 404 });
  }

  if (project.data.rsiStatus === 'running') {
    const synced = await syncInFlightRsiCycle(project.data);
    if (synced) {
      project = { success: true, data: synced.project };
    }
  }

  if (
    project.data.stage === 'publish' &&
    project.data.status === 'publishing'
  ) {
    const synced = await syncProjectPublish(project.data);
    project = { success: true, data: synced.project };
  }

  const [answers, artifacts, runs, tasks, features, rsiReleases] = await Promise.all([
    db.listAnswers(context, projectId),
    db.listArtifacts(context, projectId),
    db.listAgentRuns(context, projectId),
    db.listBuildTasks(context, projectId),
    db.listFeatures(context, projectId),
    db.listRsiReleases(context, projectId),
  ]);
  return NextResponse.json({
    success: true,
    dryRun: isDryRun(),
    project: project.data,
    answers: answers.data || [],
    artifacts: artifacts.data || [],
    agentRuns: runs.data || [],
    buildTasks: tasks.data || [],
    features: features.data || [],
    rsiReleases: rsiReleases.data || [],
  });
}
