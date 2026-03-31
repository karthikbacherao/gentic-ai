import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';

function isAuthorized(request: NextRequest): boolean {
  const adminToken = process.env.PERF_ADMIN_TOKEN;
  const provided = request.headers.get('x-perf-admin-token');
  return !!adminToken && !!provided && provided === adminToken;
}

function getEventFilePath(): string | null {
  return process.env.ASKABLE_PERF_EVENT_FILE ?? null;
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const eventFile = getEventFilePath();
  if (!eventFile) {
    return NextResponse.json(
      { error: 'ASKABLE_PERF_EVENT_FILE is not set on server' },
      { status: 500 }
    );
  }

  try {
    const body = await fs.readFile(eventFile, 'utf8');
    return new NextResponse(body, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { error: 'failed_to_read_events', message: msg },
      { status: 500 }
    );
  }
}

/**
 * Rotate the active PERF event file in-place.
 *
 * Behavior:
 * - Renames current file to: <basename>.<timestamp>.bak
 * - Creates a fresh empty file at the original path
 *
 * This allows per-run log isolation without changing env vars or deploying.
 */
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const eventFile = getEventFilePath();
  if (!eventFile) {
    return NextResponse.json(
      { error: 'ASKABLE_PERF_EVENT_FILE is not set on server' },
      { status: 500 }
    );
  }

  const dir = path.dirname(eventFile);
  const base = path.basename(eventFile);
  const rotated = path.join(dir, `${base}.${Date.now()}.bak`);

  try {
    // Ensure directory exists
    await fs.mkdir(dir, { recursive: true });

    // Rotate if source exists, otherwise just initialize empty target.
    try {
      await fs.rename(eventFile, rotated);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      // Ignore "not found"; anything else should surface.
      if (!msg.includes('ENOENT')) {
        throw e;
      }
    }

    // Recreate active file (empty)
    await fs.writeFile(eventFile, '', 'utf8');

    return NextResponse.json({
      ok: true,
      activeFile: eventFile,
      rotatedFile: rotated,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json(
      { error: 'failed_to_rotate_events', message: msg },
      { status: 500 }
    );
  }
}

