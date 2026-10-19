import { NextResponse } from 'next/server';
import { APP_VERSION } from '@/lib/constants';
import { getCursorSdkLoadError, isCursorSdkAvailable } from '@/lib/cursor/client';
import { getDbMode, isDryRun } from '@/lib/db/config';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const cursorSdkAvailable = await isCursorSdkAvailable();
  return NextResponse.json({
    ok: true,
    service: 'gentic-studio',
    version: APP_VERSION,
    dbMode: getDbMode(),
    dryRun: isDryRun(),
    cursorApiKeyConfigured: Boolean(process.env.CURSOR_API_KEY?.trim()),
    cursorSdkAvailable,
    cursorSdkLoadError: cursorSdkAvailable ? null : getCursorSdkLoadError(),
  });
}
