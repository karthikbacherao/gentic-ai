import { createGeminiLiveTokenHandler } from '@repo/lib/gemini/live-token-route';

// Mints single-use Gemini Live ephemeral tokens for first-party pages (T12).
// The long-lived API key stays on the server; never expose it via NEXT_PUBLIC_*.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export const POST = createGeminiLiveTokenHandler();
