#!/usr/bin/env node
/**
 * Rotate credentials across all apps & packages in the monorepo.
 *
 * Primary workflow:
 *   1. Generate a root rotate.keys.env listing every set env key across apps/packages:
 *        node scripts/rotate-env.mjs --write-rotate-env
 *   2. Fill in NEW values in rotate.keys.env (leave blank to skip a key).
 *   3. Dry-run, then apply (defaults to .env.development only):
 *        node scripts/rotate-env.mjs
 *        node scripts/rotate-env.mjs --apply
 *        node scripts/rotate-env.mjs --all --apply   # every .env* (dev/staging/prod/test/…)
 *
 * Safe by default: dry-run unless `--apply` is passed. Apply targets **development**
 * only unless you pass `--all` or `--env` / `--staging` / `--prod`.
 * Never prints secret values. `rotate.keys.env` is gitignored via `*.env` — never commit it.
 *
 * Only non-empty keys in rotate.keys.env are applied; blank keys are skipped.
 * Example: set just OPENAI_API_KEY and STRIPE_SECRET_KEY → only those two are rewritten.
 *
 * Special keys in rotate.keys.env / process env / flags:
 *   NEW_PG_PASSWORD              Replace password component of Postgres URLs
 *   NEW_SUPABASE_URL             Replace SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL
 *   NEW_SUPABASE_ANON_KEY        Replace anon / publishable key aliases
 *   NEW_SUPABASE_SERVICE_KEY     Replace service-role key aliases
 *
 * Any other KEY=value in rotate.keys.env replaces that KEY's value in matching .env* files.
 *
 * Options:
 *   --write-rotate-env [path]     Scan apps/packages and write rotate.keys.env (default: ./rotate.keys.env)
 *                                 (discovery scans all env files unless --env is set)
 *   --rotate-env <path>           Read new values from this file (default: ./rotate.keys.env if present)
 *   --apply                       Write changes to local .env* files (default: dry-run)
 *   --match-host <substr>         Only touch .env* files whose DATABASE_URL / SUPABASE_URL
 *                                 (or related) contains <substr>. Also limits Postgres URL
 *                                 password edits to matching hosts.
 *   --include-local               Also rotate localhost/127.0.0.1 Postgres URLs
 *   --all                         Update all .env* files (dev/staging/prod/test/local/…)
 *   --env <names>                 Limit to env(s): development | staging | production | local | test
 *                                 (default when applying: development)
 *   --dev, --development          Shorthand for --env development
 *   --staging                     Shorthand for --env staging
 *   --prod, --production          Shorthand for --env production
 *   --app <name>                  Limit to specific app/package dir name (repeatable)
 *   --pg-password <val>           New Postgres password (or NEW_PG_PASSWORD / rotate.keys.env)
 *   --supabase-url <val>          New Supabase URL
 *   --supabase-anon-key <val>     New Supabase anon key
 *   --supabase-service-key <val>  New Supabase service-role key
 *   --secrets-only                When writing rotate.keys.env, only include secret-like keys
 *   --push-cloud-run              Push rotated keys to Cloud Run via gcloud
 *   --cloud-run-env <name>        Which .env.<name> to push (default: production, or sole --env)
 *   --service-suffix <suffix>     Append suffix to Cloud Run service names
 *   --gcp-project <id>            GCP project (default: gentic-451209)
 *   --gcp-region <region>         GCP region (default: us-central1)
 *   -h, --help                    Show usage
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const DEFAULT_ROTATE_ENV = path.join(REPO_ROOT, 'rotate.keys.env');

const PG_URL_KEYS = new Set([
  'DATABASE_URL',
  'DIRECT_URL',
  'SHADOW_DATABASE_URL',
  'PLATFORM_DATABASE_URL',
  'PLATFORM_DIRECT_URL',
  'POSTGRES_URL',
  'POSTGRES_PRISMA_URL',
  'POSTGRES_URL_NON_POOLING',
  'PRISMA_DATABASE_URL',
]);

const SUPABASE_URL_KEYS = new Set(['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
const SUPABASE_ANON_KEYS = new Set([
  'SUPABASE_ANON_KEY',
  'NEXT_PUBLIC_SUPABASE_ANON_KEY',
  'SUPABASE_PUBLISHABLE_DEFAULT_KEY',
  'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY',
]);
const SUPABASE_SERVICE_KEYS = new Set(['SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE_KEY']);

/** Keys managed via special NEW_* aliases — still listed in rotate.keys.env under Special. */
const SPECIAL_NEW_KEYS = [
  'NEW_PG_PASSWORD',
  'NEW_SUPABASE_URL',
  'NEW_SUPABASE_ANON_KEY',
  'NEW_SUPABASE_SERVICE_KEY',
];

const CLOUD_RUN_SERVICES = [
  { service: 'askable-app', appDir: 'apps/askable' },
  { service: 'askable-ws', appDir: 'apps/askable' },
  { service: 'askable-wm', appDir: 'apps/workflow-manager' },
  { service: 'askable-mem', appDir: 'apps/agent-mem' },
  { service: 'knowledge-source-app', appDir: 'apps/knowledge-source' },
  { service: 'dashboard-app', appDir: 'apps/dashboard' },
  { service: 'gentic-studio', appDir: 'apps/gentic-studio' },
  { service: 'startup-studio', appDir: 'apps/startup-studio' },
];

const SECRET_KEY_RE =
  /(SECRET|TOKEN|PASSWORD|PASS(?:WORD)?|API[_-]?KEY|PRIVATE|CREDENTIAL|AUTH_TOKEN|SERVICE_KEY|SERVICE_ROLE|WEBHOOK|KEK|BLIND_INDEX|BEARER|JWT|^SECRET$|_KEY$|SID$)/i;

const SKIP_ROTATE_ENV_KEYS = new Set([
  'NODE_ENV',
  'DOTENV_CONFIG_QUIET',
  'VERCEL',
  'VERCEL_ENV',
  'PLAYWRIGHT_FALLBACK',
]);

function parseArgs(argv) {
  const opts = {
    apply: false,
    includeLocal: false,
    matchHost: '',
    envs: [],
    allEnvs: false,
    apps: [],
    pgPassword: process.env.NEW_PG_PASSWORD ?? '',
    supabaseUrl: process.env.NEW_SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.NEW_SUPABASE_ANON_KEY ?? '',
    supabaseServiceKey: process.env.NEW_SUPABASE_SERVICE_KEY ?? '',
    directReplacements: {},
    writeRotateEnv: false,
    writeRotateEnvPath: DEFAULT_ROTATE_ENV,
    rotateEnvPath: '',
    secretsOnly: false,
    pushCloudRun: false,
    cloudRunEnv: '',
    serviceSuffix: '',
    gcpProject: process.env.GCP_PROJECT_ID || 'gentic-451209',
    gcpRegion: process.env.GCP_REGION || 'us-central1',
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = () => {
      if (i + 1 >= argv.length) {
        throw new Error(`Missing value for ${arg}`);
      }
      i += 1;
      return argv[i];
    };
    const peekIsPathOrFlag = () => {
      const n = argv[i + 1];
      return n && !n.startsWith('-');
    };
    switch (arg) {
      case '--apply':
        opts.apply = true;
        break;
      case '--include-local':
        opts.includeLocal = true;
        break;
      case '--match-host':
        opts.matchHost = next();
        break;
      case '--all':
        opts.allEnvs = true;
        break;
      case '--env':
        for (const e of next().split(',')) {
          const trimmed = e.trim().toLowerCase();
          if (trimmed) opts.envs.push(trimmed);
        }
        break;
      case '--dev':
      case '--development':
        opts.envs.push('development');
        break;
      case '--staging':
        opts.envs.push('staging');
        break;
      case '--prod':
      case '--production':
        opts.envs.push('production');
        break;
      case '--app':
        opts.apps.push(next());
        break;
      case '--pg-password':
        opts.pgPassword = next();
        break;
      case '--supabase-url':
        opts.supabaseUrl = next();
        break;
      case '--supabase-anon-key':
        opts.supabaseAnonKey = next();
        break;
      case '--supabase-service-key':
        opts.supabaseServiceKey = next();
        break;
      case '--write-rotate-env':
        opts.writeRotateEnv = true;
        if (peekIsPathOrFlag()) {
          opts.writeRotateEnvPath = path.resolve(REPO_ROOT, next());
        }
        break;
      case '--rotate-env':
        opts.rotateEnvPath = path.resolve(REPO_ROOT, next());
        break;
      case '--secrets-only':
        opts.secretsOnly = true;
        break;
      case '--push-cloud-run':
        opts.pushCloudRun = true;
        break;
      case '--cloud-run-env':
        opts.cloudRunEnv = next().trim().toLowerCase();
        break;
      case '--service-suffix':
        opts.serviceSuffix = next().trim();
        break;
      case '--gcp-project':
        opts.gcpProject = next();
        break;
      case '--gcp-region':
        opts.gcpRegion = next();
        break;
      case '-h':
      case '--help':
        opts.help = true;
        break;
      default:
        throw new Error(`Unknown argument: ${arg}`);
    }
  }
  opts.envs = [...new Set(opts.envs)];
  return opts;
}

/**
 * Resolve which .env* files to touch.
 * - `--all` → every .env* file
 * - explicit `--env` / `--staging` / `--prod` / … → those only
 * - apply/rotate default → development only
 * - `--write-rotate-env` default → all files (so the template lists every set key)
 */
function resolveEnvScope(opts) {
  if (opts.allEnvs) {
    if (opts.envs.length > 0) {
      console.warn('Warning: --all ignores --env / --dev / --staging / --prod filters.');
    }
    opts.envs = [];
    return;
  }
  if (opts.envs.length > 0) return;
  if (opts.writeRotateEnv) {
    opts.envs = [];
    return;
  }
  opts.envs = ['development'];
}

function matchesEnvFilter(fileName, envs) {
  if (envs.length === 0) return true;
  return envs.some(
    (env) => fileName === `.env.${env}` || fileName === `.env.${env}.local`,
  );
}

function findEnvFiles(opts) {
  const roots = ['apps', 'packages'];
  const files = [];

  for (const root of roots) {
    const rootDir = path.join(REPO_ROOT, root);
    if (!existsSync(rootDir)) continue;

    for (const entry of readdirSync(rootDir)) {
      if (opts.apps.length > 0 && !opts.apps.includes(entry)) continue;
      const appDir = path.join(rootDir, entry);
      if (!statSync(appDir).isDirectory()) continue;

      for (const file of readdirSync(appDir)) {
        if (!file.startsWith('.env')) continue;
        if (
          file.endsWith('.example') ||
          file.endsWith('.sample') ||
          file.endsWith('.bkp') ||
          file.endsWith('.bak') ||
          file.endsWith('.backup') ||
          file.endsWith('.prev') ||
          file.includes('.prev.')
        ) {
          continue;
        }
        if (!matchesEnvFilter(file, opts.envs)) {
          continue;
        }
        const full = path.join(appDir, file);
        if (statSync(full).isFile()) {
          files.push(full);
        }
      }
    }
  }
  return files.sort();
}

function parseEnvLine(line) {
  const match = line.match(/^(\s*(?:export\s+)?)([A-Z0-9_]+)(\s*=\s*)(.*)$/);
  if (!match) return null;

  const [, prefix, key, eq, rawRest] = match;
  let quote = '';
  let value = rawRest.trim();
  let trailingComment = '';

  if (value.startsWith('"') || value.startsWith("'")) {
    quote = value[0];
    const endIdx = value.indexOf(quote, 1);
    if (endIdx > 0) {
      trailingComment = value.slice(endIdx + 1);
      value = value.slice(1, endIdx);
    }
  } else {
    const hashIdx = value.indexOf(' #');
    if (hashIdx >= 0) {
      trailingComment = value.slice(hashIdx);
      value = value.slice(0, hashIdx).trim();
    }
  }

  return { prefix, key, eq, value, quote, trailingComment };
}

function collectSetEnvKeys(opts) {
  /** @type {Map<string, { files: Set<string>, valued: number }>} */
  const keys = new Map();

  for (const file of findEnvFiles(opts)) {
    const rel = path.relative(REPO_ROOT, file);
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const parsed = parseEnvLine(line);
      if (!parsed || !parsed.value) continue;
      if (!keys.has(parsed.key)) {
        keys.set(parsed.key, { files: new Set(), valued: 0 });
      }
      const rec = keys.get(parsed.key);
      rec.files.add(rel);
      rec.valued += 1;
    }
  }
  return keys;
}

function isSecretLikeKey(key) {
  if (PG_URL_KEYS.has(key)) return true;
  if (SUPABASE_URL_KEYS.has(key) || SUPABASE_ANON_KEYS.has(key) || SUPABASE_SERVICE_KEYS.has(key)) {
    return true;
  }
  return SECRET_KEY_RE.test(key);
}

function writeRotateEnvFile(opts) {
  const collected = collectSetEnvKeys(opts);
  const allKeys = [...collected.keys()].sort((a, b) => a.localeCompare(b));

  const secretKeys = [];
  const otherKeys = [];
  for (const key of allKeys) {
    if (SKIP_ROTATE_ENV_KEYS.has(key)) continue;
    if (SPECIAL_NEW_KEYS.includes(key)) continue;
    if (isSecretLikeKey(key)) secretKeys.push(key);
    else otherKeys.push(key);
  }

  const keysForFile = opts.secretsOnly ? secretKeys : [...secretKeys, ...otherKeys];
  const lines = [
    '# rotate.keys.env — fill NEW values for keys you want to rotate across apps/packages.',
    '# Leave a value blank to skip that key. Never commit this file (matched by *.env).',
    `# Generated: ${new Date().toISOString()}`,
    `# Source: ${collected.size} unique set keys across apps/ + packages/ .env* files`,
    `# Mode: ${opts.secretsOnly ? 'secrets-only' : 'all set keys'}`,
    '#',
    '# Usage:',
    '#   1. Fill only the keys you want to rotate (blank = skip)',
    '#   2. node scripts/rotate-env.mjs                 # dry-run, .env.development only',
    '#   3. node scripts/rotate-env.mjs --apply         # write development',
    '#   4. node scripts/rotate-env.mjs --all --apply   # write every .env*',
    '#',
    '# Special NEW_* keys update Postgres URL passwords / Supabase aliases.',
    '# Any other KEY=value replaces that KEY in matching .env* files.',
    '',
    '# --- Special: Postgres URL password component (DATABASE_URL, DIRECT_URL, …) ---',
    'NEW_PG_PASSWORD=',
    '',
    '# --- Special: Supabase project / key switch ---',
    'NEW_SUPABASE_URL=',
    'NEW_SUPABASE_ANON_KEY=',
    'NEW_SUPABASE_SERVICE_KEY=',
    '',
    '# --- Secret-like keys found set in apps/packages ---',
  ];

  for (const key of secretKeys) {
    const rec = collected.get(key);
    lines.push(`# ${rec.valued} value(s) in ${rec.files.size} file(s)`);
    lines.push(`${key}=`);
  }

  if (!opts.secretsOnly) {
    lines.push('');
    lines.push('# --- Other set keys (URLs, flags, non-secret config) ---');
    lines.push('# Fill only if you intentionally want to rewrite these everywhere.');
    for (const key of otherKeys) {
      const rec = collected.get(key);
      lines.push(`# ${rec.valued} value(s) in ${rec.files.size} file(s)`);
      lines.push(`${key}=`);
    }
  }

  lines.push('');
  writeFileSync(opts.writeRotateEnvPath, lines.join('\n'), 'utf8');

  console.log(
    `==> Wrote ${path.relative(REPO_ROOT, opts.writeRotateEnvPath)} ` +
      `(${keysForFile.length} keys + ${SPECIAL_NEW_KEYS.length} special NEW_* slots)`,
  );
  console.log(`    secret-like: ${secretKeys.length}; other: ${otherKeys.length}`);
  console.log('    Fill non-empty values, then re-run this script (add --apply to write).');
}

function parseSimpleEnv(filePath) {
  if (!existsSync(filePath)) return {};
  const out = {};
  for (const line of readFileSync(filePath, 'utf8').split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const body = trimmed.startsWith('export ') ? trimmed.slice(7) : trimmed;
    const eq = body.indexOf('=');
    if (eq <= 0) continue;
    const key = body.slice(0, eq).trim();
    let val = body.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (val) out[key] = val;
  }
  return out;
}

function loadRotateEnvIntoOpts(opts) {
  const rotatePath = opts.rotateEnvPath || (existsSync(DEFAULT_ROTATE_ENV) ? DEFAULT_ROTATE_ENV : '');
  if (!rotatePath) return null;
  if (!existsSync(rotatePath)) {
    throw new Error(`rotate.keys.env not found: ${rotatePath}`);
  }

  const parsed = parseSimpleEnv(rotatePath);
  if (!opts.pgPassword && parsed.NEW_PG_PASSWORD) opts.pgPassword = parsed.NEW_PG_PASSWORD;
  if (!opts.supabaseUrl && parsed.NEW_SUPABASE_URL) opts.supabaseUrl = parsed.NEW_SUPABASE_URL;
  if (!opts.supabaseAnonKey && parsed.NEW_SUPABASE_ANON_KEY) {
    opts.supabaseAnonKey = parsed.NEW_SUPABASE_ANON_KEY;
  }
  if (!opts.supabaseServiceKey && parsed.NEW_SUPABASE_SERVICE_KEY) {
    opts.supabaseServiceKey = parsed.NEW_SUPABASE_SERVICE_KEY;
  }

  for (const [key, value] of Object.entries(parsed)) {
    if (SPECIAL_NEW_KEYS.includes(key)) continue;
    if (!value) continue;
    opts.directReplacements[key] = value;
  }

  return rotatePath;
}

function isLocalHost(host) {
  const h = host.toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === 'postgres' || h === 'db';
}

function rotatePostgresUrl(rawValue, opts) {
  let parsed;
  try {
    parsed = new URL(rawValue);
  } catch {
    return { changed: false, reason: 'unparseable-url' };
  }

  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    return { changed: false, reason: 'not-postgres' };
  }
  if (!opts.includeLocal && isLocalHost(parsed.hostname)) {
    return { changed: false, reason: 'skipped-local' };
  }
  if (opts.matchHost) {
    const haystack = `${parsed.hostname} ${parsed.username}`.toLowerCase();
    if (!haystack.includes(opts.matchHost.toLowerCase())) {
      return { changed: false, reason: 'host-mismatch' };
    }
  }

  const encoded = encodeURIComponent(opts.pgPassword);
  if (parsed.password === encoded || parsed.password === opts.pgPassword) {
    return { changed: false, reason: 'already-set' };
  }

  parsed.password = opts.pgPassword;
  return {
    changed: true,
    value: parsed.toString(),
    meta: `${parsed.hostname}:${parsed.port || '5432'}`,
  };
}

/** Host-scoped keys: when --match-host is set, only edit these if the file references that host. */
const HOST_SCOPED_KEYS = new Set([
  ...PG_URL_KEYS,
  ...SUPABASE_URL_KEYS,
  ...SUPABASE_ANON_KEYS,
  ...SUPABASE_SERVICE_KEYS,
]);

function fileReferencesHost(fileContents, matchHost) {
  if (!matchHost) return true;
  const needle = matchHost.toLowerCase();
  for (const line of fileContents.split('\n')) {
    const parsed = parseEnvLine(line);
    if (!parsed || !parsed.value) continue;
    if (!HOST_SCOPED_KEYS.has(parsed.key) && !PG_URL_KEYS.has(parsed.key) && !SUPABASE_URL_KEYS.has(parsed.key)) {
      continue;
    }
    if (parsed.value.toLowerCase().includes(needle)) return true;
    // Also check username@host in postgres URLs
    try {
      const u = new URL(parsed.value);
      if (`${u.hostname} ${u.username}`.toLowerCase().includes(needle)) return true;
    } catch {
      /* not a URL */
    }
  }
  return false;
}

function processEnvFile(filePath, opts) {
  const original = readFileSync(filePath, 'utf8');
  const lines = original.split('\n');
  const changes = [];
  const nextLines = [];
  const hostOk = fileReferencesHost(original, opts.matchHost);

  // --match-host: skip entire file for anon/service/url/direct secret rewrites when host absent.
  // Postgres password edits still run per-URL (rotatePostgresUrl also checks matchHost).
  if (opts.matchHost && !hostOk && (opts.supabaseUrl || opts.supabaseAnonKey || opts.supabaseServiceKey || Object.keys(opts.directReplacements).length > 0) && !opts.pgPassword) {
    return [];
  }

  for (const line of lines) {
    const parsed = parseEnvLine(line);
    if (!parsed) {
      nextLines.push(line);
      continue;
    }

    const { prefix, key, eq, value, quote, trailingComment } = parsed;
    if (!value) {
      nextLines.push(line);
      continue;
    }

    let updatedValue = null;
    let meta = '';
    const allowHostScoped = !opts.matchHost || hostOk;

    if (PG_URL_KEYS.has(key) && opts.pgPassword) {
      const res = rotatePostgresUrl(value, opts);
      if (res.changed) {
        updatedValue = res.value;
        meta = res.meta;
      }
    } else if (allowHostScoped && SUPABASE_URL_KEYS.has(key) && opts.supabaseUrl) {
      if (value !== opts.supabaseUrl) {
        updatedValue = opts.supabaseUrl;
        meta = 'supabase-url';
      }
    } else if (allowHostScoped && SUPABASE_ANON_KEYS.has(key) && opts.supabaseAnonKey) {
      if (value !== opts.supabaseAnonKey) {
        updatedValue = opts.supabaseAnonKey;
        meta = 'anon-key';
      }
    } else if (allowHostScoped && SUPABASE_SERVICE_KEYS.has(key) && opts.supabaseServiceKey) {
      if (value !== opts.supabaseServiceKey) {
        updatedValue = opts.supabaseServiceKey;
        meta = 'service-key';
      }
    } else if (allowHostScoped && Object.prototype.hasOwnProperty.call(opts.directReplacements, key)) {
      const nextVal = opts.directReplacements[key];
      if (value !== nextVal) {
        updatedValue = nextVal;
        meta = 'rotate.keys.env';
      }
    }

    // Direct full-URL replace from rotate.keys.env for PG keys when NEW_PG_PASSWORD is unset
    if (
      updatedValue === null &&
      PG_URL_KEYS.has(key) &&
      !opts.pgPassword &&
      Object.prototype.hasOwnProperty.call(opts.directReplacements, key)
    ) {
      const nextVal = opts.directReplacements[key];
      if (value !== nextVal) {
        updatedValue = nextVal;
        meta = 'rotate.keys.env-url';
      }
    }

    if (updatedValue !== null) {
      changes.push({ key, meta });
      const wrapped = quote ? `${quote}${updatedValue}${quote}` : updatedValue;
      nextLines.push(`${prefix}${key}${eq}${wrapped}${trailingComment}`);
    } else {
      nextLines.push(line);
    }
  }

  if (changes.length > 0 && opts.apply) {
    writeFileSync(filePath, nextLines.join('\n'), 'utf8');
  }

  return changes;
}

function pushToCloudRun(opts) {
  const rotatedKeys = new Set([
    ...(opts.pgPassword ? PG_URL_KEYS : []),
    ...(opts.supabaseUrl ? SUPABASE_URL_KEYS : []),
    ...(opts.supabaseAnonKey ? SUPABASE_ANON_KEYS : []),
    ...(opts.supabaseServiceKey ? SUPABASE_SERVICE_KEYS : []),
    ...Object.keys(opts.directReplacements),
  ]);

  const targetEnv =
    opts.cloudRunEnv || (opts.envs.length === 1 ? opts.envs[0] : 'production');

  console.log(
    `\n==> Cloud Run env sync (env=.env.${targetEnv}${opts.serviceSuffix ? `, suffix=${opts.serviceSuffix}` : ''})`,
  );
  for (const { service: baseService, appDir } of CLOUD_RUN_SERVICES) {
    const service = `${baseService}${opts.serviceSuffix}`;
    const envFile = `${appDir}/.env.${targetEnv}`;
    const fullPath = path.join(REPO_ROOT, envFile);
    if (!existsSync(fullPath)) {
      console.log(`  [skip] ${service}: ${envFile} not found`);
      continue;
    }
    const vars = parseSimpleEnv(fullPath);
    const pairs = [];
    const keys = [];
    for (const key of rotatedKeys) {
      if (vars[key]) {
        pairs.push(`${key}=${vars[key]}`);
        keys.push(key);
      }
    }
    if (pairs.length === 0) {
      console.log(`  [skip] ${service}: no matching keys in ${envFile}`);
      continue;
    }

    if (!opts.apply) {
      console.log(`  [dry-run] ${service}: would update ${keys.join(', ')}`);
      continue;
    }

    console.log(`  [update] ${service}: updating ${keys.join(', ')}`);
    const res = spawnSync(
      'gcloud',
      [
        'run',
        'services',
        'update',
        service,
        `--project=${opts.gcpProject}`,
        `--region=${opts.gcpRegion}`,
        `--update-env-vars=${pairs.join(',')}`,
      ],
      { stdio: 'inherit' },
    );
    if (res.status !== 0) {
      console.error(`  [error] gcloud update failed for ${service} (exit ${res.status})`);
    }
  }
}

function hasAnythingToRotate(opts) {
  return Boolean(
    opts.pgPassword ||
      opts.supabaseUrl ||
      opts.supabaseAnonKey ||
      opts.supabaseServiceKey ||
      Object.keys(opts.directReplacements).length > 0,
  );
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    const doc = readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*[\s\S]*?\*\//);
    console.log(doc ? doc[0] : 'See script header for usage.');
    return;
  }

  resolveEnvScope(opts);

  if (opts.writeRotateEnv) {
    writeRotateEnvFile(opts);
    return;
  }

  const loadedRotateEnv = loadRotateEnvIntoOpts(opts);

  if (!hasAnythingToRotate(opts)) {
    console.error(
      'Nothing to rotate. Either:\n' +
        '  • Run with --write-rotate-env, fill rotate.keys.env, then re-run\n' +
        '  • Or pass NEW_PG_PASSWORD / NEW_SUPABASE_* / --flags\n' +
        '  • Or put KEY=newvalue entries in rotate.keys.env\n' +
        '  (Blank keys in rotate.keys.env are ignored — fill only what you want to change.)',
    );
    process.exit(1);
  }

  const mode = opts.apply ? 'APPLY' : 'DRY-RUN';
  console.log(`==> Credential rotation [${mode}]`);
  if (loadedRotateEnv) {
    console.log(`    rotate.keys.env: ${path.relative(REPO_ROOT, loadedRotateEnv)}`);
  }
  if (opts.matchHost) console.log(`    match-host: ${opts.matchHost}`);
  console.log(`    envs: ${opts.envs.length === 0 ? 'all' : opts.envs.join(', ')}`);
  if (opts.pgPassword) console.log('    NEW_PG_PASSWORD: set');
  if (opts.supabaseUrl) console.log('    NEW_SUPABASE_URL: set');
  if (opts.supabaseAnonKey) console.log('    NEW_SUPABASE_ANON_KEY: set');
  if (opts.supabaseServiceKey) console.log('    NEW_SUPABASE_SERVICE_KEY: set');
  const directCount = Object.keys(opts.directReplacements).length;
  if (directCount > 0) {
    console.log(`    direct replacements from rotate.keys.env: ${directCount} key(s)`);
  }

  const envFiles = findEnvFiles(opts);
  let totalFiles = 0;
  let totalKeys = 0;

  for (const file of envFiles) {
    const changes = processEnvFile(file, opts);
    if (changes.length === 0) continue;
    totalFiles += 1;
    totalKeys += changes.length;
    const rel = path.relative(REPO_ROOT, file);
    const summary = changes.map((c) => (c.meta ? `${c.key}(${c.meta})` : c.key)).join(', ');
    console.log(`  ${opts.apply ? '[updated]' : '[would update]'} ${rel}: ${summary}`);
  }

  console.log(`\nSummary: ${totalKeys} key(s) across ${totalFiles} file(s).`);

  if (opts.pushCloudRun) {
    pushToCloudRun(opts);
  }

  if (!opts.apply) {
    console.log('\nDry-run only. Re-run with --apply to write changes.');
  } else {
    console.log('\nNext steps:');
    console.log('  1. If NEXT_PUBLIC_* keys changed, rebuild & redeploy affected Next.js apps.');
    console.log('  2. Remove hardcoded DB/Supabase/Redis fallbacks in Dockerfiles & source.');
    console.log('  3. See docs/open-source-remediation-plan.md (Phase 0 / task tracker).');
  }
}

main();
