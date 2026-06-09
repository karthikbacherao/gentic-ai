/**
 * Print the complete askable-homepage session prompt (system + user sections).
 *
 * Usage (from apps/askable):
 *   npx tsx scripts/print-homepage-session-prompt.ts
 *   npx tsx scripts/print-homepage-session-prompt.ts [userId]
 */
import path from 'node:path';
import { config } from 'dotenv';

const quiet = { quiet: true as const };
config({ ...quiet, path: path.join(__dirname, '..', '.env') });
config({ ...quiet, path: path.join(__dirname, '..', '.env.local') });
config({ ...quiet, path: path.join(__dirname, '..', '.env.development') });

const SITE_ID = 'askable-homepage';

function fingerprintFromSessionId(sessionId: string | null | undefined): string | null {
  if (!sessionId) return null;
  const parts = sessionId.split('_');
  const tail = parts[parts.length - 1];
  return tail && tail.length >= 4 ? tail : null;
}

async function main() {
  // Avoid Redis connection failures when mem service isn't running locally
  delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;
  delete process.env.REDIS_URL;

  const { default: prisma } = await import('@repo/database');
  const { buildVoiceSessionSystemPrompt } = await import(
    '../src/lib/user-section/build-voice-session-prompt'
  );

  let userId = process.argv[2]?.trim();
  let sessionId: string;

  if (!userId) {
    const event = await prisma.askbWidgetAnalyticsEvent.findFirst({
      where: { askbAgentId: SITE_ID, sessionId: { not: null } },
      orderBy: { timestamp: 'desc' },
      select: { sessionId: true },
    });
    const fp = fingerprintFromSessionId(event?.sessionId);
    userId = fp ?? '7apn7y';
    sessionId = event?.sessionId ?? `print_${Date.now()}_${userId.slice(0, 8)}`;
  } else {
    sessionId = `print_${Date.now()}_${userId.slice(0, 8)}`;
  }

  console.error(`[print-homepage-session-prompt] siteId=${SITE_ID} userId=${userId} sessionId=${sessionId}`);

  const prompt = await buildVoiceSessionSystemPrompt({
    siteId: SITE_ID,
    sessionId,
    userId,
    mergeCtx: { siteId: SITE_ID, source: 'voice_proxy' },
  });

  const outPath =
    process.argv[3]?.trim() ||
    path.join(__dirname, '..', 'tmp', 'askable-homepage-session-prompt.txt');

  await import('node:fs/promises').then((fs) =>
    fs.mkdir(path.dirname(outPath), { recursive: true }).then(() =>
      fs.writeFile(outPath, `${prompt}\n`, 'utf8'),
    ),
  );

  console.error(`[print-homepage-session-prompt] wrote ${prompt.length} chars → ${outPath}`);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
