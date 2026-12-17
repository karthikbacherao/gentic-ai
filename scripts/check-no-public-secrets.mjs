#!/usr/bin/env node
/**
 * Guard (T12): fail if a long-lived secret is exposed to the browser via a `NEXT_PUBLIC_*` variable.
 *
 * Anything prefixed NEXT_PUBLIC_ is inlined into client bundles. AI provider keys (Gemini / OpenAI /
 * Anthropic ...) must be minted per-session on the server instead (see packages/lib/src/gemini/*).
 *
 * Usage: node scripts/check-no-public-secrets.mjs
 * Scans git-tracked files only. Exit code 1 on violation.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** NEXT_PUBLIC_ names that look secret but are public by design. Keep this list short and justified. */
const ALLOWED = new Map([
  ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'Supabase anon key: public by design, protected by RLS'],
  ['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY', 'Supabase publishable key: public by design'],
  ['NEXT_PUBLIC_LOGGLY_CUSTOMER_TOKEN', 'Loggly client-side ingest token: write-only, public by design'],
  ['NEXT_PUBLIC_EXPERIMENT_INGEST_TOKEN', 'Experiment ingest token: write-only client beacon token'],
]);

/** Never allowed in a NEXT_PUBLIC_ name, even if the suffix is innocuous. */
const FORBIDDEN_PROVIDER = /NEXT_PUBLIC_[A-Z0-9_]*(GEMINI|GOOGLE_GENERATIVE|GOOGLE_GENAI|GOOGLE_AI|OPENAI|ANTHROPIC|GROQ|MISTRAL|XAI|PERPLEXITY|FIRECRAWL|ELEVEN|DEEPGRAM|STRIPE_SECRET|DATABASE|SERVICE_ROLE)[A-Z0-9_]*/g;
const SECRET_SUFFIX = /NEXT_PUBLIC_[A-Z0-9_]*(API_KEY|SECRET|TOKEN|PASSWORD|PRIVATE)[A-Z0-9_]*/g;

/** Paths not scanned (docs describe the rule; tests assert it; committed widget bundles are rebuilt at release). */
const SKIP = [
  /^docs\//,
  /^rlse\//,
  /\.md$/,
  /(^|\/)__tests__\//,
  /\.test\.[cm]?[jt]sx?$/,
  /(^|\/)package-lock\.json$/,
  /\.lock$/,
  /^scripts\/check-no-public-secrets\.mjs$/,
  // TODO(T12 follow-up): remove once apps/askable/public/*.js widget bundles are rebuilt.
  /^apps\/askable\/public\/.*\.js$/,
];

const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, maxBuffer: 1 << 28 })
  .toString('utf8')
  .split('\0')
  .filter(Boolean)
  .filter((f) => !SKIP.some((re) => re.test(f)));

const violations = [];

for (const file of files) {
  let text;
  try {
    text = readFileSync(path.join(root, file), 'utf8');
  } catch {
    continue;
  }
  if (text.includes('\0')) continue; // binary

  const lines = text.split('\n');
  lines.forEach((line, i) => {
    const hits = new Set([...line.matchAll(FORBIDDEN_PROVIDER)].map((m) => m[0]));
    for (const m of line.matchAll(SECRET_SUFFIX)) {
      if (!ALLOWED.has(m[0])) hits.add(m[0]);
    }
    for (const name of hits) {
      if (ALLOWED.has(name)) continue;
      violations.push(`${file}:${i + 1}  ${name}`);
    }
  });
}

if (violations.length > 0) {
  console.error('Secrets must not be exposed through NEXT_PUBLIC_* variables (they ship to browsers):\n');
  for (const v of violations) console.error(`  ${v}`);
  console.error(
    '\nMint short-lived tokens server-side instead (packages/lib/src/gemini/ephemeral-token.ts),\n' +
      'or add a justified entry to ALLOWED in scripts/check-no-public-secrets.mjs if the value is public by design.',
  );
  process.exit(1);
}

console.log(`check-no-public-secrets: OK (${files.length} files scanned)`);
