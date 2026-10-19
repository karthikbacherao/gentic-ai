import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveStudioContext } from '@/lib/auth/context';
import {
  runRsiCycleForProject,
  setRecursiveSelfImprovement,
  syncInFlightRsiCycle,
} from '@/lib/rsi/cycle';
import { getDatabaseService } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 600;

type Params = { params: Promise<{ projectId: string }> };

const patchSchema = z.object({
  recursiveSelfImprovement: z.boolean().optional(),
  rsiTimezone: z.string().trim().min(1).max(64).optional(),
  runNow: z.boolean().optional(),
  sync: z.boolean().optional(),
});

export async function GET(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const context = resolveStudioContext(request);
  const db = getDatabaseService();
  let project = await db.getProject(context, projectId);
  if (!project.success || !project.data) {
    return NextResponse.json({ success: false, error: project.error }, { status: 404 });
  }

  let message: string | undefined;
  if (project.data.rsiStatus === 'running') {
    const synced = await syncInFlightRsiCycle(project.data);
    if (synced) {
      project = { success: true, data: synced.project };
      message = synced.message;
    }
  }

  const [features, releases] = await Promise.all([
    db.listFeatures(context, projectId),
    db.listRsiReleases(context, projectId),
  ]);
  return NextResponse.json({
    success: true,
    project: project.data,
    features: features.data || [],
    rsiReleases: releases.data || [],
    message,
  });
}

export async function POST(request: NextRequest, { params }: Params) {
  const { projectId } = await params;
  const context = resolveStudioContext(request);
  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
  }

  try {
    const db = getDatabaseService();
    const existing = await db.getProject(context, projectId);
    if (!existing.success || !existing.data) {
      return NextResponse.json({ success: false, error: existing.error }, { status: 404 });
    }

    // Prefer finalizing an in-flight cycle before starting another.
    if (existing.data.rsiStatus === 'running' && (parsed.data.sync || parsed.data.runNow)) {
      const synced = await syncInFlightRsiCycle(existing.data);
      if (synced) {
        return NextResponse.json({
          success: true,
          project: synced.project,
          message: synced.message,
        });
      }
    }

    if (typeof parsed.data.recursiveSelfImprovement === 'boolean') {
      const project = await setRecursiveSelfImprovement(
        context,
        projectId,
        parsed.data.recursiveSelfImprovement,
        parsed.data.rsiTimezone,
      );
      if (parsed.data.runNow && parsed.data.recursiveSelfImprovement) {
        const cycle = await runRsiCycleForProject(project, { force: true });
        return NextResponse.json({ success: true, project: cycle.project, message: cycle.message });
      }
      return NextResponse.json({
        success: true,
        project,
        message: project.recursiveSelfImprovement
          ? `Recursive Self Improvement enabled — next run ${project.rsiNextRunAt || 'scheduled'}`
          : 'Recursive Self Improvement disabled',
      });
    }

    if (parsed.data.runNow) {
      const cycle = await runRsiCycleForProject(existing.data, { force: true });
      return NextResponse.json({ success: true, project: cycle.project, message: cycle.message });
    }

    if (parsed.data.sync) {
      return NextResponse.json({
        success: true,
        project: existing.data,
        message: 'No in-flight RSI cycle to sync',
      });
    }

    return NextResponse.json({ success: false, error: 'No RSI action specified' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'RSI update failed' },
      { status: 500 },
    );
  }
}
