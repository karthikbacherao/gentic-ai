#!/usr/bin/env node
/**
 * CLI: live tool-dispatch for a tenant's configured integration ops.
 *
 * Loads apps/askable .env.test (overrides) + packages/database env as fallback.
 *
 * Examples:
 *   npm run dispatch:tenant -- --read --tenant-id askable-abc --connection-id clxyz
 *   npm run dispatch:tenant -- --read --limit 5
 *   npm run dispatch:tenant -- --update --external-id 003xx000004TmiQ
 *   npm run dispatch:tenant -- --read --update --connection-id clxyz --external-id 003xx
 *   npm run dispatch:tenant -- --all
 */
import { parseArgs } from 'node:util';

import prisma from '@repo/database';

import { createIntegrationPullSyncStack } from '../src/factory/create-integration-pull-sync-stack.js';
import { CRM_CONTACTS_READ_OP_ID } from '../src/ops/crm/contacts-read.js';
import { CRM_CONTACTS_UPDATE_OP_ID } from '../src/ops/crm/contacts-update.js';
import { listTenantConfiguredProbes } from '../src/test-utils/tenant-e2e-discovery.js';
import {
  buildTenantE2eDispatchRequest,
  readTenantE2eEnvFromProcess,
  resolveTenantE2eProbeDecision,
} from '../src/test-utils/tenant-e2e-probes.js';
import type { TenantOpProbe } from '../src/test-utils/tenant-e2e-types.js';
import {
  formatTenantE2eReport,
  runTenantIntegrationE2e,
} from '../src/test-utils/tenant-e2e-runner.js';
import {
  formatTenantIdEnvHint,
  loadIntegrationScriptEnv,
  resolveTenantIdFromEnv,
} from './load-integration-script-env.js';
import { printTenantIntegrationDiagnostics } from './tenant-integration-diagnostics.js';

function printHelp(): void {

  // eslint-disable-next-line no-console -- CLI help
  console.log(`
Usage: npm run dispatch:tenant -- [options]

Options:
  --tenant-id <id>       Tenant id (or INTEGRATIONS_E2E_TENANT_ID / INTEGRATIONS_DISPATCH_TENANT_ID)
  --connection-id <id>   Optional if tenant has one connection (auto-selected)
  --vendor <vendor>      Filter by vendor (e.g. salesforce, hubspot)
  --read                 Run crm.contacts.read
  --update               Run crm.contacts.update
  --all                  Run all configured ops (tenant E2E probe set; read-only unless env mutations)
  --list                 Show connections/probes for tenant (no vendor API calls)
  --limit <n>            Read limit (default 5)
  --external-id <id>     Salesforce/CRM record id for update (or INTEGRATIONS_E2E_CRM_EXTERNAL_ID)
  -h, --help             Show this help

Env (from apps/askable/.env.test):
  DATABASE_URL, INTEGRATION_GCP_PROJECT_ID, INTEGRATION_SECRET_BACKEND
  INTEGRATIONS_DISPATCH_TENANT_ID, INTEGRATIONS_E2E_CRM_EXTERNAL_ID
  INTEGRATIONS_E2E_ALLOW_MUTATIONS=1  (required for --update unless using --all with env set)
`);

}

function resolveTenantId(values: { 'tenant-id'?: string }): string | undefined {

  return values[`tenant-id`]?.trim() || resolveTenantIdFromEnv();

}

function filterProbes(
  probes: TenantOpProbe[],
  input: {
    connectionId?: string;
    vendor?: string;
    opIds: string[];
  },
): TenantOpProbe[] {

  return probes.filter((probe) => {
    if (input.connectionId && probe.connectionId !== input.connectionId) {
      return false;
    }
    if (input.vendor && probe.vendor !== input.vendor) {
      return false;
    }
    return input.opIds.includes(probe.opId);
  });

}

/**
 * Picks connection when tenant has one match; requires explicit id when ambiguous.
 */
function resolveConnectionIdFilter(
  probes: TenantOpProbe[],
  explicit?: string,
): string | undefined {

  const fromArg = explicit?.trim();
  if (fromArg) {
    return fromArg;
  }

  const fromEnv = process.env.INTEGRATIONS_DISPATCH_CONNECTION_ID?.trim();
  if (fromEnv) {
    return fromEnv;
  }

  const unique = [...new Set(probes.map((probe) => probe.connectionId))];
  if (unique.length === 1) {
    return unique[0];
  }
  if (unique.length > 1) {
    console.error(
      `Multiple connections match this request. Pass --connection-id or set ` +
        `INTEGRATIONS_DISPATCH_CONNECTION_ID in .env.test:\n` +
        unique.map((id) => `  ${id}`).join(`\n`),
    );
    process.exit(1);
  }

  return undefined;

}

async function main(): Promise<void> {

  const { loadedFiles } = loadIntegrationScriptEnv();

  const { values } = parseArgs({
    options: {
      'tenant-id': { type: `string` },
      'connection-id': { type: `string` },
      vendor: { type: `string` },
      limit: { type: `string`, default: `5` },
      'external-id': { type: `string` },
      read: { type: `boolean`, default: false },
      update: { type: `boolean`, default: false },
      all: { type: `boolean`, default: false },
      list: { type: `boolean`, default: false },
      help: { type: `boolean`, short: `h`, default: false },
    },
  });

  if (values.help) {
    printHelp();
    return;
  }

  const tenantId = resolveTenantId(values);
  if (!tenantId) {
    console.error(`Missing tenant id. Pass --tenant-id or set env in .env.test.\n`);
    console.error(formatTenantIdEnvHint(loadedFiles));
    process.exit(1);
  }

  if (!process.env.DATABASE_URL?.trim()) {
    console.error(`DATABASE_URL is not set. Check apps/askable/.env.test.`);
    process.exit(1);
  }

  if (values.list) {
    await printTenantIntegrationDiagnostics(prisma, tenantId, [
      CRM_CONTACTS_READ_OP_ID,
      CRM_CONTACTS_UPDATE_OP_ID,
    ]);
    await prisma.$disconnect();
    return;
  }

  const runAll = values.all;
  const runRead = values.read || (!runAll && !values.update);
  const runUpdate = values.update;

  if (!runAll && !runRead && !runUpdate) {
    printHelp();
    process.exit(1);
  }

  const stack = createIntegrationPullSyncStack(prisma);

  if (runAll) {
    const env = readTenantE2eEnvFromProcess();
    const report = await runTenantIntegrationE2e({
      prisma,
      tenantId,
      dispatcher: stack.toolDispatcher,
      env,
      correlationPrefix: `dispatch-cli`,
    });
    // eslint-disable-next-line no-console -- CLI output
    console.log(formatTenantE2eReport(report));
    process.exit(report.failed > 0 ? 1 : 0);
  }

  const opIds: string[] = [];
  if (runRead) {
    opIds.push(CRM_CONTACTS_READ_OP_ID);
  }
  if (runUpdate) {
    opIds.push(CRM_CONTACTS_UPDATE_OP_ID);
  }

  const allForOps = filterProbes(
    await listTenantConfiguredProbes(prisma, tenantId),
    {
      vendor: values.vendor?.trim(),
      opIds,
    },
  );

  const connectionId = resolveConnectionIdFilter(
    allForOps,
    values[`connection-id`],
  );

  const probes = filterProbes(allForOps, {
    connectionId,
    opIds,
  });

  if (probes.length === 0) {
    console.error(
      `No matching configured ops for tenant "${tenantId}".\n`,
    );
    await printTenantIntegrationDiagnostics(prisma, tenantId, opIds);
    process.exit(1);
  }

  if (connectionId && probes[0]) {
    // eslint-disable-next-line no-console -- CLI output
    console.log(
      `Using connection ${connectionId} (${probes[0].vendor}${probes[0].displayName ? ` — ${probes[0].displayName}` : ``})`,
    );
  }

  const env = readTenantE2eEnvFromProcess();
  if (runUpdate) {
    env.allowMutations = true;
    env.crmExternalId =
      values[`external-id`]?.trim() || env.crmExternalId;
    if (!env.crmExternalId) {
      console.error(`--update requires --external-id or INTEGRATIONS_E2E_CRM_EXTERNAL_ID`);
      process.exit(1);
    }
  }

  const readLimit = Number.parseInt(values.limit ?? `5`, 10);
  let exitCode = 0;

  for (const probe of probes) {
    const decision = resolveTenantE2eProbeDecision(probe, env);
    if (!decision.run) {
      // eslint-disable-next-line no-console -- CLI output
      console.log(`SKIP ${probe.vendor}/${probe.opId}: ${decision.reason}`);
      continue;
    }

    const correlationId = `dispatch-cli:${Date.now()}:${probe.opId}`;
    const request = await buildTenantE2eDispatchRequest({
      prisma,
      tenantId,
      probe,
      env,
      correlationId,
    });

    if (probe.opId === CRM_CONTACTS_READ_OP_ID) {
      request.args.limit = readLimit;
    }

    if (probe.opId === CRM_CONTACTS_UPDATE_OP_ID && values[`external-id`]) {
      request.args.externalId = values[`external-id`].trim();
      request.args.fields = {
        callSummary: `Askable dispatch CLI ${correlationId}`,
      };
    }

    try {
      const result = await stack.toolDispatcher.dispatch(request);
      // eslint-disable-next-line no-console -- CLI output
      console.log(`OK ${probe.vendor}/${probe.opId} (connection ${probe.connectionId})`);
      // eslint-disable-next-line no-console -- CLI output
      console.log(JSON.stringify(result.result, null, 2));
    } catch (err) {
      exitCode = 1;
      const message = err instanceof Error ? err.message : String(err);
      console.error(`FAIL ${probe.vendor}/${probe.opId}: ${message}`);
    }
  }

  await prisma.$disconnect();
  process.exit(exitCode);

}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
