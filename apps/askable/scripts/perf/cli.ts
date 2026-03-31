/**
 * Minimal perf CLI entry: only `fs` so stderr flushes immediately when piped (`2>&1 | tee`).
 * Heavy logic lives in cli-main.ts (loaded after boot).
 * @see ./cli-main.ts
 */
import fs from 'fs';

void (async () => {
  fs.writeSync(
    2,
    `[perf] boot pid=${process.pid} node=${process.version} (loading cli-main…)\n`
  );
  const start = Date.now();
  const hb = setInterval(() => {
    fs.writeSync(
      2,
      `[perf] still loading cli-main (${Math.round((Date.now() - start) / 1000)}s) — tsx may be compiling…\n`
    );
  }, 10_000);
  try {
    const { main } = await import('./cli-main.js');
    clearInterval(hb);
    await main();
  } catch (e) {
    clearInterval(hb);
    throw e;
  }
})().catch((e: unknown) => {
  const msg = e instanceof Error ? e.stack ?? e.message : String(e);
  fs.writeSync(2, `${msg}\n`);
  process.exit(1);
});
