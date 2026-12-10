#!/usr/bin/env node
/**
 * Rotate Supabase / Postgres credentials across all apps & packages in the monorepo.
 *
 * Safe by default: runs in dry-run mode unless `--apply` is passed.
 * Never prints secret values.
 *
 * Pass new credentials via env vars (recommended, avoids shell history) or flags:
 *   NEW_PG_PASSWORD='...' \
 *   NEW_SUPABASE_ANON_KEY='...' \
 *   NEW_SUPABASE_SERVICE_KEY='...' \
 *   node scripts/rotate-supabase-postgres-creds.mjs --match-host supabase --apply
 *
 * Options:
 *   --apply                       Write changes to local .env* files (default: dry-run)
 *   --match-host <substr>         Only rotate Postgres URLs whose host/user contains <substr>
 *                                 (skips localhost/127.0.0.1 automatically unless --include-local)
 *   --include-local               Also rotate localhost/127.0.0.1 Postgres URLs
 *   --env <names>                 Limit to env(s), comma-separated or repeatable:
 *                                 development | staging | production | local | test
 *   --dev, --development          Shorthand for --env development (also matches .env.development.local)
 *   --staging                     Shorthand for --env staging (also matches .env.staging.local)
 *   --prod, --production          Shorthand for --env production (also matches .env.production.local)
 *   --app <name>                  Limit to specific app/package dir name (repeatable)
 *   --pg-password <val>           New Postgres password (or set NEW_PG_PASSWORD)
 *   --supabase-url <val>          New Supabase URL (or set NEW_SUPABASE_URL)
 *   --supabase-anon-key <val>     New Supabase anon key (or set NEW_SUPABASE_ANON_KEY)
 *   --supabase-service-key <val>  New Supabase service-role key (or set NEW_SUPABASE_SERVICE_KEY)
 *   --push-cloud-run              Push rotated keys to Cloud Run via gcloud
 *   --cloud-run-env <name>        Which .env.<name> to push to Cloud Run (default: production, or sole --env)
 *   --service-suffix <suffix>     Append suffix to Cloud Run service names (e.g. -staging, -dev)
 *   --gcp-project <id>            GCP project for Cloud Run (default: gentic-451209)
 *   --gcp-region <region>         GCP region for Cloud Run (default: us-central1)
 *   -h, --help                    Show usage
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');

const PG_URL_KEYS = new Set([
  'DATABASE_URL',
  'DIRECT_URL',
  'SHADOW_DATABASE_URL',
  'POSTGRES_URL',
  'POSTGRES_PRISMA_URL',
  'POSTGRES_URL_NON_POOLING',
]);

const SUPABASE_URL_KEYS = new Set(['SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL']);
const SUPABASE_ANON_KEYS = new Set(['SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY']);
const SUPABASE_SERVICE_KEYS = new Set(['SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE_KEY']);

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

function parseArgs(argv) {
  const opts = {
    apply: false,
    includeLocal: false,
    matchHost: '',
    envs: [],
    apps: [],
    pgPassword: process.env.NEW_PG_PASSWORD ?? '',
    supabaseUrl: process.env.NEW_SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.NEW_SUPABASE_ANON_KEY ?? '',
    supabaseServiceKey: process.env.NEW_SUPABASE_SERVICE_KEY ?? '',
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
        if (file.endsWith('.example') || file.endsWith('.sample') || file.endsWith('.bkp')) {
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
  if (parsed.password === encoded) {
    return { changed: false, reason: 'already-set' };
  }

  parsed.password = encoded;
  return {
    changed: true,
    value: parsed.toString(),
    meta: `${parsed.hostname}:${parsed.port || '5432'}`,
  };
}

function processEnvFile(filePath, opts) {
  const original = readFileSync(filePath, 'utf8');
  const lines = original.split('\n');
  const changes = [];
  const nextLines = [];

  for (const line of lines) {
    const match = line.match(/^(\s*(?:export\s+)?)([A-Z0-9_]+)(\s*=\s*)(.*)$/);
    if (!match) {
      nextLines.push(line);
      continue;
    }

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

    if (!value) {
      nextLines.push(line);
      continue;
    }

    let updatedValue = null;
    let meta = '';

    if (PG_URL_KEYS.has(key) && opts.pgPassword) {
      const res = rotatePostgresUrl(value, opts);
      if (res.changed) {
        updatedValue = res.value;
        meta = res.meta;
      }
    } else if (SUPABASE_URL_KEYS.has(key) && opts.supabaseUrl) {
      if (value !== opts.supabaseUrl) {
        updatedValue = opts.supabaseUrl;
        meta = 'supabase-url';
      }
    } else if (SUPABASE_ANON_KEYS.has(key) && opts.supabaseAnonKey) {
      if (value !== opts.supabaseAnonKey) {
        updatedValue = opts.supabaseAnonKey;
        meta = 'anon-key';
      }
    } else if (SUPABASE_SERVICE_KEYS.has(key) && opts.supabaseServiceKey) {
      if (value !== opts.supabaseServiceKey) {
        updatedValue = opts.supabaseServiceKey;
        meta = 'service-key';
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
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (val) out[key] = val;
  }
  return out;
}

function pushToCloudRun(opts) {
  const rotatedKeys = new Set([
    ...(opts.pgPassword ? PG_URL_KEYS : []),
    ...(opts.supabaseUrl ? SUPABASE_URL_KEYS : []),
    ...(opts.supabaseAnonKey ? SUPABASE_ANON_KEYS : []),
    ...(opts.supabaseServiceKey ? SUPABASE_SERVICE_KEYS : []),
  ]);

  const targetEnv =
    opts.cloudRunEnv || (opts.envs.length === 1 ? opts.envs[0] : 'production');

  console.log(`\n==> Cloud Run env sync (env=.env.${targetEnv}${opts.serviceSuffix ? `, suffix=${opts.serviceSuffix}` : ''})`);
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

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    const doc = readFileSync(fileURLToPath(import.meta.url), 'utf8').match(/\/\*\*[\s\S]*?\*\//);
    console.log(doc ? doc[0] : 'See script header for usage.');
    return;
  }

  if (!opts.pgPassword && !opts.supabaseUrl && !opts.supabaseAnonKey && !opts.supabaseServiceKey) {
    console.error(
      'Nothing to rotate. Provide at least one of: NEW_PG_PASSWORD, NEW_SUPABASE_URL, NEW_SUPABASE_ANON_KEY, NEW_SUPABASE_SERVICE_KEY (or matching --flags).',
    );
    process.exit(1);
  }

  const mode = opts.apply ? 'APPLY' : 'DRY-RUN';
  console.log(`==> Supabase/Postgres credential rotation [${mode}]`);
  if (opts.matchHost) console.log(`    match-host: ${opts.matchHost}`);
  if (opts.envs.length > 0) console.log(`    envs: ${opts.envs.join(', ')}`);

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
    console.log('  1. If NEXT_PUBLIC_SUPABASE_ANON_KEY changed, rebuild & redeploy affected Next.js apps.');
    console.log('  2. Remove hardcoded DB/Supabase fallbacks in Dockerfiles & source (T07, T09 in docs/open-source-remediation-plan.md).');
  }
}

main();
