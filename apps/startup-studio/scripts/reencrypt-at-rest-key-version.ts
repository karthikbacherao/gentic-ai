/**
 * Re-encrypt envelopes from prior KEK versions to LAUNCHOS_DATA_KEK_VERSION.
 *
 * Usage:
 *   LAUNCHOS_DATA_ENCRYPTION=on \
 *   LAUNCHOS_DATA_KEK=<new> LAUNCHOS_DATA_KEK_VERSION=2 \
 *   LAUNCHOS_DATA_KEK_PRIOR='{"1":"<old>"}' \
 *   npx tsx scripts/reencrypt-at-rest-key-version.ts [--dry-run]
 */
import { PrismaClient } from '../src/generated/prisma';
import {
  decodeStoredJson,
  decodeStoredString,
  encodeJsonForStorage,
  encodeStringForStorage,
  isDataEncryptionEnabled,
  isEnvelope,
  resetCryptoKeyCache,
} from '../src/lib/crypto';
import { getCurrentKeyVersion } from '../src/lib/crypto/config';
import { parseEnvelope } from '../src/lib/crypto/envelope';
import { artifactPayloadCtx, factValueCtx, userFieldCtx } from '../src/lib/crypto/field-contexts';

function dbUrl(): string {
  const url = process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('DATABASE_URL or DIRECT_URL required');
  return url;
}

function envelopeVersion(value: unknown): number | null {
  if (typeof value !== 'string' || !isEnvelope(value)) return null;
  try {
    return parseEnvelope(value).version;
  } catch {
    return null;
  }
}

async function main() {
  process.env.LAUNCHOS_DATA_ENCRYPTION = process.env.LAUNCHOS_DATA_ENCRYPTION || 'on';
  resetCryptoKeyCache();
  if (!isDataEncryptionEnabled()) {
    throw new Error('Set LAUNCHOS_DATA_ENCRYPTION=on');
  }
  const dryRun = process.argv.includes('--dry-run');
  const current = getCurrentKeyVersion();
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl() } } });
  let upgraded = 0;
  let skipped = 0;

  try {
    const artifacts = await prisma.founderStageArtifact.findMany({ orderBy: { id: 'asc' } });
    for (const row of artifacts) {
      const ver = envelopeVersion(row.payload);
      if (ver == null || ver >= current) {
        skipped += 1;
        continue;
      }
      const ctx = artifactPayloadCtx({
        tenantId: row.tenantId,
        userId: row.userId,
        artifactKey: row.artifactKey,
        version: row.version,
        rowId: row.id,
      });
      const plain = decodeStoredJson(row.payload, ctx);
      const next = encodeJsonForStorage(plain, ctx);
      if (!dryRun) {
        await prisma.founderStageArtifact.update({
          where: { id: row.id },
          data: { payload: next as object },
        });
      }
      upgraded += 1;
    }

    const facts = await prisma.founderWorkspaceFact.findMany({ orderBy: { id: 'asc' } });
    for (const row of facts) {
      const ver = envelopeVersion(row.value);
      if (ver == null || ver >= current) {
        skipped += 1;
        continue;
      }
      const ctx = factValueCtx({
        tenantId: row.tenantId,
        userId: row.userId,
        factKey: row.factKey,
      });
      const plain = decodeStoredJson(row.value, ctx);
      const next = encodeJsonForStorage(plain, ctx);
      if (!dryRun) {
        await prisma.founderWorkspaceFact.update({
          where: { id: row.id },
          data: { value: next as object },
        });
      }
      upgraded += 1;
    }

    const users = await prisma.startupStudioUser.findMany({ orderBy: { id: 'asc' } });
    for (const row of users) {
      for (const column of ['email', 'name'] as const) {
        const raw = row[column];
        const ver = envelopeVersion(raw);
        if (ver == null || ver >= current) {
          skipped += 1;
          continue;
        }
        const ctx = userFieldCtx(row.tenantId, row.userId, column);
        const plain = decodeStoredString(raw, ctx);
        const next = encodeStringForStorage(plain, ctx);
        if (!dryRun) {
          await prisma.startupStudioUser.update({
            where: { id: row.id },
            data: { [column]: next },
          });
        }
        upgraded += 1;
      }
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log({ dryRun, currentVersion: current, upgraded, skipped });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
