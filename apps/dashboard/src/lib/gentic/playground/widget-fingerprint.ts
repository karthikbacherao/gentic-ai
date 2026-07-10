/**
 * Browser fingerprint for dashboard playground ws-multi sessions.
 */

export async function generateWidgetFingerprint(): Promise<string> {
  const components: string[] = [];
  if (typeof navigator !== 'undefined') {
    components.push(navigator.userAgent);
  }
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.textBaseline = 'top';
      ctx.font = '14px Arial';
      ctx.fillText('Gentic Dashboard Playground', 2, 2);
      components.push(canvas.toDataURL().substring(0, 100));
    }
  } catch {
    // ignore
  }
  if (typeof screen !== 'undefined') {
    components.push(`${screen.width}x${screen.height}`);
    components.push(`${screen.colorDepth}`);
  }
  if (typeof Intl !== 'undefined') {
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone);
  }
  const combined = components.join('|');
  let hash = 0;
  for (let i = 0; i < combined.length; i++) {
    const char = combined.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash;
  }
  return `dash_${Math.abs(hash).toString(36)}`;
}
