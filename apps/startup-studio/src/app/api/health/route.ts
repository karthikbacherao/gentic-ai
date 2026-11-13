import { NextResponse } from 'next/server';
import { APP_PRODUCT, APP_VERSION } from '@/lib/constants';
import { getDataEncryptionConfig } from '@/lib/crypto';
import { getDbConfig } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const config = getDbConfig();
  const encryption = getDataEncryptionConfig();
  return NextResponse.json({
    ok: true,
    product: APP_PRODUCT,
    version: APP_VERSION,
    dbMode: config.mode,
    schema: config.schemaName,
    tenantId: config.appTenantId,
    encryption: encryption.enabled ? 'on' : 'off',
    encryptionPolicy: encryption.policy,
    encryptionKeyVersion: encryption.currentVersion,
  });
}
