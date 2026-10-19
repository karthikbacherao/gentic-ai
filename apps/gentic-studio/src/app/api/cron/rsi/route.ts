import { NextRequest, NextResponse } from 'next/server';
import { syncInFlightPublishDeployments } from '@/lib/pipeline/orchestrator';
import { runDueRsiCycles } from '@/lib/rsi/cycle';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
/** Allow long Cloud Agent stages under Cloud Run. */
export const maxDuration = 600;

function authorizeCron(request: NextRequest): boolean {
  const secret = process.env.STUDIO_CRON_SECRET?.trim();
  if (!secret) return false;
  const header = request.headers.get('authorization') || '';
  if (header === `Bearer ${secret}`) return true;
  const query = request.nextUrl.searchParams.get('secret');
  return query === secret;
}

/**
 * Recursive Self Improvement tick: sync in-flight cycles + start due daily releases.
 * Schedule Cloud Scheduler every 10–15 minutes (not only at 08:00) so background RSI
 * finalizes after Cloud Agents finish when no dashboard is open:
 *   POST /api/cron/rsi  Authorization: Bearer $STUDIO_CRON_SECRET
 */
export async function POST(request: NextRequest) {
  if (!authorizeCron(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const [publishSync, result] = await Promise.all([
      syncInFlightPublishDeployments(),
      runDueRsiCycles(),
    ]);
    return NextResponse.json({
      success: true,
      publishSync: publishSync.map((r) => ({
        projectId: r.project.id,
        slug: r.project.slug,
        status: r.project.status,
        message: r.message,
      })),
      processed: result.processed,
      results: result.results.map((r) => ({
        projectId: r.project.id,
        slug: r.project.slug,
        message: r.message,
        releaseVersion: r.releaseVersion,
        featureKeys: r.featureKeys,
      })),
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'RSI cron failed',
      },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  return POST(request);
}
