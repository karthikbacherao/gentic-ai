#!/usr/bin/env node
/**
 * Remint platform access tokens, reset demo@gentic.in passwords, update Studio DB,
 * upsert Vercel env, and trigger production redeploys for published Studio apps.
 *
 * From apps/gentic-studio:
 *   node scripts/refresh-platform-tokens.mjs
 *   node scripts/refresh-platform-tokens.mjs messaging-management-for-ceos team-manager-dashboard
 */
import { randomBytes, scryptSync } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function loadEnvFiles() {
  for (const name of ['.env.local', '.env.production', '.env', '.env.development']) {
    const file = path.join(appRoot, name);
    if (!existsSync(file)) continue;
    for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq < 1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = value;
    }
  }
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function decodeTokenExp(token) {
  if (!token?.startsWith('gpt_v1.')) return null;
  try {
    const body = token.slice('gpt_v1.'.length);
    const payloadB64 = body.slice(0, body.lastIndexOf('.'));
    const json = Buffer.from(payloadB64, 'base64url').toString('utf8');
    const payload = JSON.parse(json);
    return typeof payload.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

function psql(sql, { parseJson = false } = {}) {
  const databaseUrl = process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error('DATABASE_URL / DIRECT_URL missing');
  const tmp = path.join(tmpdir(), `studio-refresh-${process.pid}-${Date.now()}.sql`);
  writeFileSync(tmp, sql, 'utf8');
  try {
    const out = execFileSync(
      'psql',
      [databaseUrl, '-v', 'ON_ERROR_STOP=1', '-q', '-t', '-A', '-f', tmp],
      { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 },
    ).trim();
    if (!parseJson) return out;
    if (!out) return null;
    // psql can print notice lines; take the last non-empty JSON-looking line.
    const lines = out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const jsonLine = [...lines].reverse().find((l) => l.startsWith('{') || l.startsWith('['));
    if (!jsonLine) throw new Error(`psql expected JSON, got: ${out.slice(0, 200)}`);
    return JSON.parse(jsonLine);
  } finally {
    try {
      unlinkSync(tmp);
    } catch {
      /* ignore */
    }
  }
}

function psqlJson(sql) {
  return psql(sql, { parseJson: true });
}

function psqlExec(sql) {
  return psql(sql, { parseJson: false });
}

function sqlLiteral(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function provision({ baseUrl, secret, tenantId, schemaName }) {
  const response = await fetch(`${baseUrl}/api/platform/tenants`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      tenantId,
      pgSchema: schemaName,
      label: tenantId,
      services: ['login', 'db', 'memory', 'agent', 'workflow', 'knowledge'],
      ownerUserId: 'studio-operator',
    }),
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok || !body.accessToken) {
    throw new Error(`Provision failed (${response.status}): ${JSON.stringify(body).slice(0, 300)}`);
  }
  return body.accessToken;
}

async function seedDemo({ baseUrl, token, email, password, name }) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  const bootstrapRes = await fetch(`${baseUrl}/api/platform/db/bootstrap`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!bootstrapRes.ok) {
    const body = await bootstrapRes.json().catch(() => ({}));
    throw new Error(`Bootstrap failed (${bootstrapRes.status}): ${JSON.stringify(body).slice(0, 200)}`);
  }

  const passwordHash = hashPassword(password);

  const readRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      operation: 'read',
      table: 'users',
      where: { email },
    }),
  });
  const readBody = await readRes.json().catch(() => ({}));
  const existing =
    readRes.ok && readBody.data && typeof readBody.data === 'object' ? readBody.data : null;

  if (existing) {
    const updateRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        operation: 'update',
        table: 'users',
        where: { email },
        data: { passwordHash, name, role: 'admin' },
      }),
    });
    const updateBody = await updateRes.json().catch(() => ({}));
    if (!updateRes.ok) {
      throw new Error(`Demo update failed: ${JSON.stringify(updateBody).slice(0, 250)}`);
    }
    return 'updated';
  }

  const createRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      operation: 'create',
      table: 'users',
      data: { email, name, passwordHash, role: 'admin' },
    }),
  });
  const createBody = await createRes.json().catch(() => ({}));
  if (!createRes.ok) {
    const errText = JSON.stringify(createBody);
    if (createRes.status === 400 && /already exists|23505/i.test(errText)) {
      const updateRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          operation: 'update',
          table: 'users',
          where: { email },
          data: { passwordHash, name, role: 'admin' },
        }),
      });
      const updateBody = await updateRes.json().catch(() => ({}));
      if (!updateRes.ok) {
        throw new Error(`Demo update after conflict failed: ${JSON.stringify(updateBody).slice(0, 250)}`);
      }
      return 'updated-after-conflict';
    }
    throw new Error(`Demo create failed: ${errText.slice(0, 250)}`);
  }
  return 'created';
}

function parseGithubRepo({ githubRepo, githubUrl, slug }) {
  const org = process.env.GITHUB_ORG?.trim() || 'gentic-ai';
  const fromField = githubRepo?.trim();
  if (fromField) {
    if (fromField.includes('/')) {
      return fromField.replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '');
    }
    return `${org}/${fromField}`;
  }
  if (githubUrl) {
    try {
      const pathname = new URL(githubUrl).pathname.replace(/^\/|\/$/g, '').replace(/\.git$/, '');
      if (pathname.includes('/')) return pathname;
      if (pathname) return `${org}/${pathname}`;
    } catch {
      /* ignore */
    }
  }
  if (slug) return `${org}/${slug}`;
  return null;
}

async function upsertVercelEnvAndDeploy({
  slug,
  schemaName,
  accessToken,
  baseUrl,
  githubRepo,
  githubUrl,
}) {
  const token = process.env.VERCEL_TOKEN?.trim();
  if (!token) return { skipped: true, reason: 'VERCEL_TOKEN missing' };

  const teamId = process.env.VERCEL_TEAM_ID?.trim();
  const projectName = slug
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
  const qs = teamId ? `?teamId=${encodeURIComponent(teamId)}` : '';
  const gitRepo = parseGithubRepo({ githubRepo, githubUrl, slug });

  const envVars = [
    {
      key: 'NEXT_PUBLIC_APP_TENANT_ID',
      value: slug,
      type: 'plain',
      target: ['production', 'preview', 'development'],
    },
    {
      key: 'STARTER_PG_SCHEMA',
      value: schemaName,
      type: 'plain',
      target: ['production', 'preview', 'development'],
    },
    {
      key: 'STARTER_DB_MODE',
      value: 'platform',
      type: 'plain',
      target: ['production', 'preview', 'development'],
    },
    {
      key: 'GENTIC_PLATFORM_BASE_URL',
      value: baseUrl,
      type: 'plain',
      target: ['production', 'preview', 'development'],
    },
    {
      key: 'GENTIC_PLATFORM_ACCESS_TOKEN',
      value: accessToken,
      type: 'encrypted',
      target: ['production', 'preview', 'development'],
    },
  ];

  // Resolve or create project id
  let projectId = null;
  let projectCreated = false;
  const getRes = await fetch(
    `https://api.vercel.com/v9/projects/${encodeURIComponent(projectName)}${qs}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (getRes.ok) {
    const project = await getRes.json();
    projectId = project.id;
  } else if (getRes.status === 404) {
    const createBody = {
      name: projectName,
      framework: 'nextjs',
      ...(gitRepo
        ? { gitRepository: { type: 'github', repo: gitRepo } }
        : {}),
    };
    const createRes = await fetch(`https://api.vercel.com/v10/projects${qs}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(createBody),
    });
    let created = await createRes.json().catch(() => ({}));
    if (!createRes.ok && gitRepo) {
      // Retry without git if Vercel cannot access the repo
      const retry = await fetch(`https://api.vercel.com/v10/projects${qs}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: projectName, framework: 'nextjs' }),
      });
      created = await retry.json().catch(() => ({}));
      if (!retry.ok || !created.id) {
        throw new Error(
          `Vercel create project failed (${retry.status}): ${created.error?.message || JSON.stringify(created).slice(0, 200)}`,
        );
      }
    } else if (!createRes.ok || !created.id) {
      throw new Error(
        `Vercel create project failed (${createRes.status}): ${created.error?.message || JSON.stringify(created).slice(0, 200)}`,
      );
    }
    projectId = created.id;
    projectCreated = true;
  } else {
    const body = await getRes.json().catch(() => ({}));
    throw new Error(
      `Vercel project lookup failed (${getRes.status}): ${body.error?.message || projectName}`,
    );
  }

  const envRes = await fetch(
    `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/env${qs}${qs ? '&' : '?'}upsert=true`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(envVars),
    },
  );
  if (!envRes.ok) {
    // Fallback: upsert one-by-one
    const results = [];
    for (const env of envVars) {
      const one = await fetch(
        `https://api.vercel.com/v10/projects/${encodeURIComponent(projectId)}/env${qs}${qs ? '&' : '?'}upsert=true`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(env),
        },
      );
      const body = await one.json().catch(() => ({}));
      results.push({ key: env.key, ok: one.ok, status: one.status, error: body.error?.message });
    }
    const failed = results.filter((r) => !r.ok);
    if (failed.length) {
      throw new Error(`Vercel env upsert failed: ${JSON.stringify(failed)}`);
    }
  }

  if (!gitRepo) {
    return {
      ok: true,
      projectId,
      projectCreated,
      envKeysSet: envVars.map((e) => e.key),
      deploymentId: null,
      warning: 'No github repo — env updated only',
    };
  }

  const [org, repo] = gitRepo.split('/');
  const deployRes = await fetch(`https://api.vercel.com/v13/deployments${qs}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: projectName,
      project: projectName,
      gitSource: { type: 'github', org, repo, ref: 'main' },
      target: 'production',
    }),
  });
  const deployBody = await deployRes.json().catch(() => ({}));
  if (!deployRes.ok || !deployBody.id) {
    return {
      ok: true,
      projectId,
      projectCreated,
      envKeysSet: envVars.map((e) => e.key),
      deploymentId: null,
      warning: `Deploy failed (${deployRes.status}): ${deployBody.error?.message || JSON.stringify(deployBody).slice(0, 200)}`,
    };
  }

  return {
    ok: true,
    projectId,
    projectCreated,
    envKeysSet: envVars.map((e) => e.key),
    deploymentId: deployBody.id,
    deploymentUrl: deployBody.url ? `https://${deployBody.url}` : null,
  };
}

async function main() {
  loadEnvFiles();

  const baseUrl = (process.env.GENTIC_PLATFORM_BASE_URL || 'https://askable.gentic.in').replace(
    /\/$/,
    '',
  );
  const secret = process.env.PLATFORM_PROVISION_SECRET?.trim();
  if (!secret) throw new Error('PLATFORM_PROVISION_SECRET missing');

  const only = process.argv.slice(2).map((s) => s.trim()).filter(Boolean);
  const email = (process.env.STARTER_DEMO_EMAIL || 'demo@gentic.in').trim().toLowerCase();
  const password = (process.env.STARTER_DEMO_PASSWORD || 'demo-password').trim();
  const name = (process.env.STARTER_DEMO_NAME || 'Demo User').trim();
  const now = Date.now();
  const refreshIfExpiresWithinMs = 7 * 24 * 60 * 60 * 1000;

  const rows = psqlJson(`
    select coalesce(json_agg(row_to_json(t)), '[]'::json)
    from (
      select id, slug, "pgSchema", "platformAccessToken", "githubRepo", "githubUrl",
             "vercelAppUrl", "vercelProjectId", stage, status
      from gentic_studio.projects
      where stage = 'publish'
      order by slug
    ) t;
  `);

  const targets = (rows || []).filter((r) => {
    if (only.length && !only.includes(r.slug)) return false;
    // Explicit slug list always refreshes; otherwise only expired / soon-to-expire.
    if (only.length) return true;
    const exp = decodeTokenExp(r.platformAccessToken);
    if (!exp) return true;
    return exp <= now + refreshIfExpiresWithinMs;
  });

  console.log(`Refreshing ${targets.length} of ${(rows || []).length} publish-stage projects…`);
  console.log(`Platform: ${baseUrl}`);
  console.log(`Demo: ${email} / ${password}`);

  const summary = [];

  for (const project of targets) {
    console.log(`\n=== ${project.slug} (${project.pgSchema}) ===`);
    const exp = decodeTokenExp(project.platformAccessToken);
    console.log(
      'old token exp:',
      exp ? new Date(exp).toISOString() : 'unknown/invalid',
      exp && exp <= now ? '(EXPIRED)' : '',
    );

    try {
      const accessToken = await provision({
        baseUrl,
        secret,
        tenantId: project.slug,
        schemaName: project.pgSchema,
      });
      console.log('minted new token');

      const seedResult = await seedDemo({
        baseUrl,
        token: accessToken,
        email,
        password,
        name,
      });
      console.log('demo user:', seedResult);

      psqlExec(`
        update gentic_studio.projects
        set "platformAccessToken" = ${sqlLiteral(accessToken)},
            "platformTenantId" = ${sqlLiteral(project.slug)},
            "updatedAt" = now()
        where id = ${sqlLiteral(project.id)};
      `);
      console.log('studio DB updated');

      const vercel = await upsertVercelEnvAndDeploy({
        slug: project.slug,
        schemaName: project.pgSchema,
        accessToken,
        baseUrl,
        githubRepo: project.githubRepo,
        githubUrl: project.githubUrl,
      });
      console.log('vercel:', JSON.stringify(vercel));

      if (vercel.deploymentId) {
        const deployUrlSql = vercel.deploymentUrl
          ? `"vercelDeploymentUrl" = ${sqlLiteral(vercel.deploymentUrl)},`
          : '';
        psqlExec(`
          update gentic_studio.projects
          set "vercelProjectId" = coalesce(${sqlLiteral(vercel.projectId)}, "vercelProjectId"),
              "vercelDeploymentId" = ${sqlLiteral(vercel.deploymentId)},
              ${deployUrlSql}
              "vercelDeploymentStatus" = 'BUILDING',
              status = 'publishing',
              "updatedAt" = now()
          where id = ${sqlLiteral(project.id)};
        `);
      }

      summary.push({ slug: project.slug, ok: true, deploymentId: vercel.deploymentId || null });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('FAILED:', message);
      summary.push({ slug: project.slug, ok: false, error: message });
    }
  }

  console.log('\n--- summary ---');
  for (const row of summary) {
    console.log(row.ok ? `OK  ${row.slug} deploy=${row.deploymentId || 'none'}` : `ERR ${row.slug}: ${row.error}`);
  }
  console.log(`\nDone. Demo login: ${email} / ${password} (tenant = app slug).`);
  if (summary.some((r) => !r.ok)) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
