import { APP_VERSION, STARTER_APP_PRODUCT } from '@/lib/constants';
import { jsonOk } from '@/lib/api/errors';
import { getDbMode } from '@/lib/db/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  return jsonOk({
    status: 'ok',
    product: STARTER_APP_PRODUCT,
    version: APP_VERSION,
    dbMode: getDbMode(),
    timestamp: new Date().toISOString(),
  });
}
