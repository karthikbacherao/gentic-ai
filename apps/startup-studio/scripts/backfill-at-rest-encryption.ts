/**
 * Backfill plaintext LaunchOS rows to AES-GCM envelopes.
 *
 * Usage (from apps/startup-studio):
 *   LAUNCHOS_DATA_ENCRYPTION=on \
 *   LAUNCHOS_DATA_KEK=... LAUNCHOS_DATA_BLIND_INDEX_KEY=... \
 *   npx tsx scripts/backfill-at-rest-encryption.ts [--dry-run] [--table=artifacts] [--batch=100]
 *
 * Requires prisma mode + DATABASE_URL / DIRECT_URL.
 */
import { PrismaClient } from '../src/generated/prisma';
import {
  encodeJsonForStorage,
  encodeNullableStringForStorage,
  encodeStringForStorage,
  isDataEncryptionEnabled,
  isEnvelope,
  normalizeEmail,
  resetCryptoKeyCache,
} from '../src/lib/crypto';
import { resolveEmailHash } from '../src/lib/crypto/email-hash';
import {
  artifactPayloadCtx,
  eventPayloadCtx,
  factValueCtx,
  researchJobFieldCtx,
  uploadFieldCtx,
  userFieldCtx,
  waitlistFieldCtx,
} from '../src/lib/crypto/field-contexts';

type Counts = { scanned: number; encrypted: number; already: number; failed: number };

function parseArgs(argv: string[]) {
  let dryRun = false;
  let batch = 100;
  let table: string | 'all' = 'all';
  for (const arg of argv) {
    if (arg === '--dry-run') dryRun = true;
    else if (arg.startsWith('--batch=')) batch = Number.parseInt(arg.slice(8), 10) || 100;
    else if (arg.startsWith('--table=')) table = arg.slice(8) || 'all';
  }
  return { dryRun, batch, table };
}

function emptyCounts(): Counts {
  return { scanned: 0, encrypted: 0, already: 0, failed: 0 };
}

function dbUrl(): string {
  const url = process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL?.trim();
  if (!url) throw new Error('DATABASE_URL or DIRECT_URL required');
  return url;
}

async function backfillArtifacts(prisma: PrismaClient, batch: number, dryRun: boolean) {
  const counts = emptyCounts();
  let cursor: string | undefined;
  for (;;) {
    const rows = await prisma.founderStageArtifact.findMany({
      take: batch,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
    });
    if (!rows.length) break;
    for (const row of rows) {
      counts.scanned += 1;
      cursor = row.id;
      try {
        if (typeof row.payload === 'string' && isEnvelope(row.payload)) {
          counts.already += 1;
          continue;
        }
        const ctx = artifactPayloadCtx({
          tenantId: row.tenantId,
          userId: row.userId,
          artifactKey: row.artifactKey,
          version: row.version,
          rowId: row.id,
        });
        const encoded = encodeJsonForStorage(row.payload, ctx);
        if (!dryRun) {
          await prisma.founderStageArtifact.update({
            where: { id: row.id },
            data: { payload: encoded as object },
          });
        }
        counts.encrypted += 1;
      } catch (error) {
        counts.failed += 1;
        console.error(`artifact ${row.id}`, error);
      }
    }
    if (rows.length < batch) break;
  }
  return counts;
}

async function backfillFacts(prisma: PrismaClient, batch: number, dryRun: boolean) {
  const counts = emptyCounts();
  let cursor: string | undefined;
  for (;;) {
    const rows = await prisma.founderWorkspaceFact.findMany({
      take: batch,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
    });
    if (!rows.length) break;
    for (const row of rows) {
      counts.scanned += 1;
      cursor = row.id;
      try {
        if (typeof row.value === 'string' && isEnvelope(row.value)) {
          counts.already += 1;
          continue;
        }
        const encoded = encodeJsonForStorage(
          row.value,
          // Match store AAD: logicalKey=factKey only (no rowId).
          factValueCtx({
            tenantId: row.tenantId,
            userId: row.userId,
            factKey: row.factKey,
          }),
        );
        if (!dryRun) {
          await prisma.founderWorkspaceFact.update({
            where: { id: row.id },
            data: { value: encoded as object },
          });
        }
        counts.encrypted += 1;
      } catch (error) {
        counts.failed += 1;
        console.error(`fact ${row.id}`, error);
      }
    }
    if (rows.length < batch) break;
  }
  return counts;
}

async function backfillEvents(prisma: PrismaClient, batch: number, dryRun: boolean) {
  const counts = emptyCounts();
  let cursor: string | undefined;
  for (;;) {
    const rows = await prisma.founderWorkspaceEvent.findMany({
      take: batch,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
    });
    if (!rows.length) break;
    for (const row of rows) {
      counts.scanned += 1;
      cursor = row.id;
      try {
        if (typeof row.payload === 'string' && isEnvelope(row.payload)) {
          counts.already += 1;
          continue;
        }
        const encoded = encodeJsonForStorage(
          row.payload,
          // Match store AAD: logicalKey=eventType only (no rowId).
          eventPayloadCtx({
            tenantId: row.tenantId,
            userId: row.userId,
            eventType: row.eventType,
          }),
        );
        if (!dryRun) {
          await prisma.founderWorkspaceEvent.update({
            where: { id: row.id },
            data: { payload: encoded as object },
          });
        }
        counts.encrypted += 1;
      } catch (error) {
        counts.failed += 1;
        console.error(`event ${row.id}`, error);
      }
    }
    if (rows.length < batch) break;
  }
  return counts;
}

async function backfillUsers(prisma: PrismaClient, batch: number, dryRun: boolean) {
  const counts = emptyCounts();
  let cursor: string | undefined;
  for (;;) {
    const rows = await prisma.startupStudioUser.findMany({
      take: batch,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
    });
    if (!rows.length) break;
    for (const row of rows) {
      counts.scanned += 1;
      cursor = row.id;
      try {
        const emailPlain = isEnvelope(row.email)
          ? null
          : normalizeEmail(row.email);
        const namePlain = isEnvelope(row.name) ? null : row.name;
        if (!emailPlain && !namePlain && isEnvelope(row.email) && isEnvelope(row.name)) {
          // Still refresh emailHash to HMAC if blind key present.
          counts.already += 1;
          continue;
        }
        const email = emailPlain ?? row.email;
        // If already enveloped we cannot re-derive plaintext email for hash without decrypt —
        // skip hash upgrade when enveloped (login already used hash at create time).
        const emailHash = emailPlain ? resolveEmailHash(emailPlain) : row.emailHash;
        const emailStored = emailPlain
          ? encodeStringForStorage(emailPlain, userFieldCtx(row.tenantId, row.userId, 'email'))
          : row.email;
        const nameStored = namePlain
          ? encodeStringForStorage(namePlain, userFieldCtx(row.tenantId, row.userId, 'name'))
          : row.name;
        if (!dryRun) {
          await prisma.startupStudioUser.update({
            where: { id: row.id },
            data: { email: emailStored, name: nameStored, emailHash },
          });
        }
        void email;
        counts.encrypted += 1;
      } catch (error) {
        counts.failed += 1;
        console.error(`user ${row.id}`, error);
      }
    }
    if (rows.length < batch) break;
  }
  return counts;
}

async function backfillWaitlist(prisma: PrismaClient, batch: number, dryRun: boolean) {
  const counts = emptyCounts();
  let cursor: string | undefined;
  for (;;) {
    const rows = await prisma.startupStudioWaitlist.findMany({
      take: batch,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
    });
    if (!rows.length) break;
    for (const row of rows) {
      counts.scanned += 1;
      cursor = row.id;
      try {
        const emailPlain = isEnvelope(row.email) ? null : normalizeEmail(row.email);
        const emailHash = emailPlain ? resolveEmailHash(emailPlain) : row.emailHash;
        const w = (column: 'email' | 'background' | 'stage' | 'bottleneck' | 'metadata') =>
          waitlistFieldCtx(row.tenantId, emailHash, column);
        if (
          emailPlain == null &&
          (row.background == null || isEnvelope(row.background)) &&
          (row.stage == null || isEnvelope(row.stage)) &&
          (row.bottleneck == null || isEnvelope(row.bottleneck)) &&
          (row.metadata == null ||
            (typeof row.metadata === 'string' && isEnvelope(row.metadata)))
        ) {
          counts.already += 1;
          continue;
        }
        if (!dryRun) {
          await prisma.startupStudioWaitlist.update({
            where: { id: row.id },
            data: {
              emailHash,
              email: emailPlain
                ? encodeStringForStorage(emailPlain, w('email'))
                : row.email,
              background:
                row.background == null || isEnvelope(row.background)
                  ? row.background
                  : encodeNullableStringForStorage(row.background, w('background')),
              stage:
                row.stage == null || isEnvelope(row.stage)
                  ? row.stage
                  : encodeNullableStringForStorage(row.stage, w('stage')),
              bottleneck:
                row.bottleneck == null || isEnvelope(row.bottleneck)
                  ? row.bottleneck
                  : encodeNullableStringForStorage(row.bottleneck, w('bottleneck')),
              metadata:
                row.metadata == null ||
                (typeof row.metadata === 'string' && isEnvelope(row.metadata))
                  ? row.metadata === null
                    ? undefined
                    : (row.metadata as object)
                  : (encodeJsonForStorage(row.metadata, w('metadata')) as object),
            },
          });
        }
        counts.encrypted += 1;
      } catch (error) {
        counts.failed += 1;
        console.error(`waitlist ${row.id}`, error);
      }
    }
    if (rows.length < batch) break;
  }
  return counts;
}

async function backfillUploads(prisma: PrismaClient, batch: number, dryRun: boolean) {
  const counts = emptyCounts();
  let cursor: string | undefined;
  for (;;) {
    const rows = await prisma.founderUpload.findMany({
      take: batch,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
    });
    if (!rows.length) break;
    for (const row of rows) {
      counts.scanned += 1;
      cursor = row.id;
      try {
        const fnCtx = uploadFieldCtx({
          tenantId: row.tenantId,
          userId: row.userId,
          column: 'filename',
          storageKey: row.storageKey,
          rowId: row.id,
        });
        const parseCtx = uploadFieldCtx({
          tenantId: row.tenantId,
          userId: row.userId,
          column: 'parseJson',
          storageKey: row.storageKey,
          rowId: row.id,
        });
        const filenameDone = isEnvelope(row.filename);
        const parseDone =
          row.parseJson == null ||
          (typeof row.parseJson === 'string' && isEnvelope(row.parseJson));
        if (filenameDone && parseDone) {
          counts.already += 1;
          continue;
        }
        if (!dryRun) {
          await prisma.founderUpload.update({
            where: { id: row.id },
            data: {
              filename: filenameDone
                ? row.filename
                : encodeStringForStorage(row.filename, fnCtx),
              parseJson: parseDone
                ? row.parseJson === null
                  ? undefined
                  : (row.parseJson as object)
                : (encodeJsonForStorage(row.parseJson, parseCtx) as object),
            },
          });
        }
        counts.encrypted += 1;
      } catch (error) {
        counts.failed += 1;
        console.error(`upload ${row.id}`, error);
      }
    }
    if (rows.length < batch) break;
  }
  return counts;
}

async function backfillResearchJobs(prisma: PrismaClient, batch: number, dryRun: boolean) {
  const counts = emptyCounts();
  let cursor: string | undefined;
  for (;;) {
    const rows = await prisma.ideationResearchJob.findMany({
      take: batch,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: 'asc' },
    });
    if (!rows.length) break;
    for (const row of rows) {
      counts.scanned += 1;
      cursor = row.id;
      try {
        const c = (column: string) =>
          researchJobFieldCtx({
            tenantId: row.tenantId,
            userId: row.userId,
            jobId: row.id,
            column,
          });
        const briefDone = isEnvelope(row.researchBrief);
        const snapDone =
          typeof row.taskSnapshot === 'string' && isEnvelope(row.taskSnapshot);
        if (briefDone && snapDone) {
          counts.already += 1;
          continue;
        }
        if (!dryRun) {
          await prisma.ideationResearchJob.update({
            where: { id: row.id },
            data: {
              researchBrief: briefDone
                ? row.researchBrief
                : encodeStringForStorage(row.researchBrief, c('researchBrief')),
              taskSnapshot: snapDone
                ? (row.taskSnapshot as object)
                : (encodeJsonForStorage(row.taskSnapshot, c('taskSnapshot')) as object),
              planText:
                row.planText == null || isEnvelope(row.planText)
                  ? row.planText
                  : encodeNullableStringForStorage(row.planText, c('planText')),
              reportText:
                row.reportText == null || isEnvelope(row.reportText)
                  ? row.reportText
                  : encodeNullableStringForStorage(row.reportText, c('reportText')),
              reportCitations:
                row.reportCitations == null ||
                (typeof row.reportCitations === 'string' &&
                  isEnvelope(row.reportCitations))
                  ? (row.reportCitations as object | undefined)
                  : (encodeJsonForStorage(row.reportCitations, c('reportCitations')) as object),
              providerMeta:
                row.providerMeta == null ||
                (typeof row.providerMeta === 'string' && isEnvelope(row.providerMeta))
                  ? (row.providerMeta as object | undefined)
                  : (encodeJsonForStorage(row.providerMeta, c('providerMeta')) as object),
              error:
                row.error == null || isEnvelope(row.error)
                  ? row.error
                  : encodeNullableStringForStorage(row.error, c('error')),
            },
          });
        }
        counts.encrypted += 1;
      } catch (error) {
        counts.failed += 1;
        console.error(`research job ${row.id}`, error);
      }
    }
    if (rows.length < batch) break;
  }
  return counts;
}

async function main() {
  process.env.LAUNCHOS_DATA_ENCRYPTION = process.env.LAUNCHOS_DATA_ENCRYPTION || 'on';
  resetCryptoKeyCache();
  if (!isDataEncryptionEnabled()) {
    throw new Error('Set LAUNCHOS_DATA_ENCRYPTION=on before backfill');
  }

  const { dryRun, batch, table } = parseArgs(process.argv.slice(2));
  const prisma = new PrismaClient({ datasources: { db: { url: dbUrl() } } });
  const results: Record<string, Counts> = {};

  const run = async (name: string, fn: () => Promise<Counts>) => {
    if (table !== 'all' && table !== name) return;
    console.log(`\n== ${name}${dryRun ? ' (dry-run)' : ''} ==`);
    results[name] = await fn();
    console.log(results[name]);
  };

  try {
    await run('artifacts', () => backfillArtifacts(prisma, batch, dryRun));
    await run('facts', () => backfillFacts(prisma, batch, dryRun));
    await run('workspace_events', () => backfillEvents(prisma, batch, dryRun));
    await run('users', () => backfillUsers(prisma, batch, dryRun));
    await run('waitlist', () => backfillWaitlist(prisma, batch, dryRun));
    await run('uploads', () => backfillUploads(prisma, batch, dryRun));
    await run('research_jobs', () => backfillResearchJobs(prisma, batch, dryRun));
  } finally {
    await prisma.$disconnect();
  }

  const failed = Object.values(results).reduce((n, c) => n + c.failed, 0);
  console.log('\nDone.', { dryRun, results });
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
