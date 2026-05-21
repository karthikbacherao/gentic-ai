# @repo/integrations

Askable **Phase 1** integration platform code (Design Spec §2, Build Plan **§H**).

## Credentials (H2)

GCP Secret Manager is the sole secret store. Database rows hold **`secretResourceName`** + **`secretVersion`** only.

### Environment

| Variable | Purpose |
|----------|---------|
| `INTEGRATION_GCP_PROJECT_ID` | GCP project for new secrets (falls back to `GCP_PROJECT_ID` / `GOOGLE_CLOUD_PROJECT`) |
| Application Default Credentials | Workload identity / `gcloud auth application-default login` for local dev |

### Usage

```ts
import {
  createGcpSecretManagerCredentialsProvider,
  IntegrationConnectionCredentialsService,
} from '@repo/integrations';
import prisma from '@repo/database';

const provider = createGcpSecretManagerCredentialsProvider();
const credentials = new IntegrationConnectionCredentialsService(prisma, provider);

// Read (fail-closed if soft-deleted)
const { secretPlaintext } = await credentials.resolveActiveConnectionSecret(
  connectionId,
  tenantId,
);

// Save / rotate after vendor validate ping
await credentials.persistValidatedSecret({
  tenantId,
  vendor: 'hubspot',
  plaintext: apiKey,
  validate: async (secret) => hubspotPing(secret),
  gcpSecretId: 'askable-int-tenant-a-hubspot',
});
```

Soft delete stops new secret access; Secret Manager payloads are retained per compliance runbook (§4).
