import { NextResponse } from 'next/server';
import { requireSessionUser, prereqJson } from '@/lib/founder-fit/prerequisites';
import { syncMvpUnlock } from '@/lib/mvp/sync-unlock';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Lightweight stage-status snapshot for nav refresh after locks. */
export async function GET() {
  const gate = await requireSessionUser();
  if (!gate.ok) return prereqJson(gate.failure);

  const progress = await syncMvpUnlock({
    tenantId: gate.user.tenantId,
    userId: gate.user.userId,
  });

  const stageStatusById = Object.fromEntries(
    progress.map((row) => [row.stageId, row.status]),
  );

  return NextResponse.json({ stageStatusById, progress });
}
