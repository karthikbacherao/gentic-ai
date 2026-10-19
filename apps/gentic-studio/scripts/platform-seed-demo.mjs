#!/usr/bin/env node
/**
 * Seed a product tenant demo user via Askable platform API.
 *
 * From apps/gentic-studio:
 *   node scripts/platform-seed-demo.mjs crm-workflows
 *   node scripts/platform-seed-demo.mjs crm-workflows crm_workflows
 *
 * Loads .env.local, .env.production, .env (first wins per key).
 * Requires PLATFORM_PROVISION_SECRET and GENTIC_PLATFORM_BASE_URL.
 */
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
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

function slugToPgSchema(slug) {
  return slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 63);
}

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function main() {
  loadEnvFiles();

  const tenantId = (process.argv[2] || '').trim();
  const schemaName = (process.argv[3] || slugToPgSchema(tenantId)).trim();
  if (!tenantId) {
    console.error('Usage: node scripts/platform-seed-demo.mjs <tenantId> [pgSchema]');
    console.error('Example: node scripts/platform-seed-demo.mjs crm-workflows');
    process.exit(1);
  }

  const baseUrl = (process.env.GENTIC_PLATFORM_BASE_URL || 'https://askable.gentic.in').replace(
    /\/$/,
    '',
  );
  const secret = process.env.PLATFORM_PROVISION_SECRET?.trim();
  if (!secret) {
    console.error('PLATFORM_PROVISION_SECRET is missing (set in .env.production / .env.local).');
    process.exit(1);
  }

  const email = (process.env.STARTER_DEMO_EMAIL || 'demo@gentic.in').trim().toLowerCase();
  const password = (process.env.STARTER_DEMO_PASSWORD || 'demo-password').trim();
  const name = (process.env.STARTER_DEMO_NAME || 'Demo User').trim();

  console.log(`Platform: ${baseUrl}`);
  console.log(`Tenant:   ${tenantId}`);
  console.log(`Schema:   ${schemaName}`);
  console.log(`Demo:     ${email}`);

  const provisionRes = await fetch(`${baseUrl}/api/platform/tenants`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      tenantId,
      pgSchema: schemaName,
      label: tenantId,
      services: ['login', 'db'],
      ownerUserId: 'studio-operator',
    }),
  });
  const provisionBody = await provisionRes.json().catch(() => ({}));
  if (!provisionRes.ok || !provisionBody.accessToken) {
    console.error('Provision failed:', provisionRes.status, provisionBody);
    process.exit(1);
  }
  const token = provisionBody.accessToken;
  console.log('Provisioned access token.');

  const bootstrapRes = await fetch(`${baseUrl}/api/platform/db/bootstrap`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  const bootstrapBody = await bootstrapRes.json().catch(() => ({}));
  if (!bootstrapRes.ok) {
    console.error('Bootstrap failed:', bootstrapRes.status, bootstrapBody);
    process.exit(1);
  }
  console.log('Bootstrap:', bootstrapBody.message || bootstrapBody.tables || 'ok');

  const readRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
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
    console.log(`Demo user already exists (id=${existing.id}). Updating password hash…`);
    const updateRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operation: 'update',
        table: 'users',
        where: { email },
        data: { passwordHash: hashPassword(password), name, role: 'admin' },
      }),
    });
    const updateBody = await updateRes.json().catch(() => ({}));
    if (!updateRes.ok) {
      console.error('Update failed:', updateRes.status, updateBody);
      process.exit(1);
    }
    console.log('Updated demo user password.');
  } else {
    const createRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        operation: 'create',
        table: 'users',
        data: {
          email,
          name,
          passwordHash: hashPassword(password),
          role: 'admin',
        },
      }),
    });
    const createBody = await createRes.json().catch(() => ({}));
    if (!createRes.ok) {
      const errText = JSON.stringify(createBody);
      // Read can fail under PgBouncer flakiness while the row already exists.
      if (createRes.status === 400 && /already exists|23505/i.test(errText)) {
        console.log('Create hit unique constraint — updating existing demo user…');
        const updateRes = await fetch(`${baseUrl}/api/platform/db/ops`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            operation: 'update',
            table: 'users',
            where: { email },
            data: { passwordHash: hashPassword(password), name, role: 'admin' },
          }),
        });
        const updateBody = await updateRes.json().catch(() => ({}));
        if (!updateRes.ok) {
          console.error('Update after conflict failed:', updateRes.status, updateBody);
          process.exit(1);
        }
        console.log('Updated demo user password.');
      } else {
        console.error('Create failed:', createRes.status, createBody);
        process.exit(1);
      }
    } else {
      console.log('Created demo user:', createBody.data?.id || createBody.id || 'ok');
    }
  }

  console.log(`\nLogin with tenant=${tenantId} email=${email} password=${password}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
