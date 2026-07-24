/** Public HTTPS base for Twilio TwiML webhooks. */
export function getAskablePublicBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.API_URL ||
    process.env.NEXT_PUBLIC_TWILIO_API_URL ||
    'https://askable.gentic.in';
  return raw.replace(/\/$/, '');
}
