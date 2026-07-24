/**
 * Shared whisper text for Exotel Connect / exoML and Twilio callee whisper.
 */

export function buildWhisperText(
  handoffSummary?: string,
  qualifyingResults?: Record<string, string>,
): string {
  const parts: string[] = [];
  if (handoffSummary && handoffSummary.trim()) {
    parts.push(`Summary: ${handoffSummary.trim()}`);
  }
  if (qualifyingResults && Object.keys(qualifyingResults).length > 0) {
    const qList = Object.entries(qualifyingResults)
      .map(([k, v]) => `${k}: ${v}`)
      .join('; ');
    parts.push(`Qualifying answers: ${qList}`);
  }
  if (parts.length === 0) return 'Incoming transfer from the Voicebot.';
  const full = `New sales lead from Voicebot. ${parts.join(' ')}`;
  // Keep TTS whisper short for latency and cost.
  return full.length > 400 ? `${full.slice(0, 397)}...` : full;
}

export function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
