import { NextRequest, NextResponse } from 'next/server';
import { recordLemlistWebhookEvent } from '@/lib/integrations/lemlist';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const payload = JSON.parse(rawBody || '{}');

    if (Array.isArray(payload)) {
      for (const item of payload) {
        await recordLemlistWebhookEvent(item);
      }
    } else {
      await recordLemlistWebhookEvent(payload);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[lemlist-webhook] Error handling webhook', error);
    return NextResponse.json(
      { error: 'Internal error' },
      { status: 500 }
    );
  }
}

