#!/usr/bin/env node
/**
 * Creates a HubSpot CRM contact for tenant E2E (uses saved connection secret).
 *
 * Usage:
 *   npx tsx scripts/create-hubspot-test-contact.ts --tenant-id askable-xxx [--connection-id clxxx]
 */
import { parseArgs } from 'node:util';

import prisma from '@repo/database';

import { createIntegrationStack } from '../src/factory/create-integration-stack.js';
import {
  loadIntegrationScriptEnv,
  resolveTenantIdFromEnv,
} from './load-integration-script-env.js';

async function main(): Promise<void> {

  loadIntegrationScriptEnv();

  const { values } = parseArgs({
    options: {
      'tenant-id': { type: `string` },
      'connection-id': { type: `string` },
    },
  });

  const tenantId =
    values[`tenant-id`]?.trim() || resolveTenantIdFromEnv();
  if (!tenantId) {
    console.error(`Missing --tenant-id or INTEGRATIONS_DISPATCH_TENANT_ID`);
    process.exit(1);
  }

  let connectionId = values[`connection-id`]?.trim();
  if (!connectionId) {
    const row = await prisma.integrationConnection.findFirst({
      where: { tenantId, vendor: `hubspot`, status: `ACTIVE` },
      orderBy: { updatedAt: `desc` },
    });
    if (!row) {
      console.error(`No ACTIVE hubspot connection for tenant ${tenantId}`);
      process.exit(1);
    }
    connectionId = row.id;
  }

  const timestamp = Date.now();
  const email = `askable-e2e-${timestamp}@example.com`;
  const lastname = `E2E ${timestamp}`;

  const stack = createIntegrationStack(prisma);
  const { secretPlaintext } =
    await stack.connectionCredentials.resolveActiveConnectionSecret(
      connectionId,
      tenantId,
    );

  const response = await fetch(`https://api.hubapi.com/crm/v3/objects/contacts`, {
    method: `POST`,
    headers: {
      Authorization: `Bearer ${secretPlaintext.trim()}`,
      'Content-Type': `application/json`,
    },
    body: JSON.stringify({
      properties: {
        email,
        firstname: `Askable`,
        lastname,
      },
    }),
  });

  const body = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    console.error(`HubSpot create failed (${response.status}):`, body);
    process.exit(1);
  }

  console.log(
    JSON.stringify(
      {
        connectionId,
        externalId: body.id,
        email,
        firstName: `Askable`,
        lastName: lastname,
        e2eEnv: `INTEGRATIONS_E2E_CRM_EXTERNAL_ID=${String(body.id)}`,
      },
      null,
      2,
    ),
  );

  await prisma.$disconnect();

}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
