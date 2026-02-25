import { NextRequest, NextResponse } from 'next/server';
import { recordMailerLiteWebhookEvent, verifyMailerLiteSignature } from '@/lib/integrations/mailerlite';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const signature =
    req.headers.get('x-mailerlite-signature') ||
    req.headers.get('X-MailerLite-Signature');

  const rawBody = await req.text();

  // If a signature and secret are configured, enforce verification.
  // If no signature is present (common in local/dev), allow the request.
  if (signature && !verifyMailerLiteSignature(rawBody, signature)) {
    console.log('Invalid MailerLite signature = ', signature);
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody);

    if (Array.isArray(payload)) {
      // Batched events case
      for (const item of payload) {
        await recordMailerLiteWebhookEvent(item);
      }
    } else {
      await recordMailerLiteWebhookEvent(payload);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('[mailerlite-webhook] Error handling webhook', error);
    return NextResponse.json(
      { error: 'Internal error' },
      { status: 500 }
    );
  }
}

