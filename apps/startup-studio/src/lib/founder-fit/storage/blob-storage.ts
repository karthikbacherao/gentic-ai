import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { decryptBytes, encryptBytes, isDataEncryptionEnabled } from '@/lib/crypto';
import { uploadFieldCtx } from '@/lib/crypto/field-contexts';

const DEFAULT_BUCKET = 'launchos-founder-uploads';

type MemoryBlob = { body: Buffer; mimeType: string };

const globalForBlobs = globalThis as typeof globalThis & {
  __startupStudioFounderBlobs?: Map<string, MemoryBlob>;
};

/** Survive Next.js HMR / route recompiles that would otherwise clear module-scoped Maps. */
const memoryBlobs =
  globalForBlobs.__startupStudioFounderBlobs ??
  (globalForBlobs.__startupStudioFounderBlobs = new Map<string, MemoryBlob>());

let storageClient: SupabaseClient | null = null;
const ensuredBuckets = new Set<string>();

function resolveSupabaseServiceKey(): string | undefined {
  return (
    process.env.SUPABASE_SERVICE_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    undefined
  );
}

function getStorageClient(): SupabaseClient {
  if (storageClient) return storageClient;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = resolveSupabaseServiceKey();
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error(
      'SUPABASE_URL and SUPABASE_SERVICE_KEY (or SUPABASE_SERVICE_ROLE_KEY) are required for founder uploads',
    );
  }
  storageClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return storageClient;
}

export function getFounderUploadBucket(): string {
  return process.env.LAUNCHOS_UPLOAD_BUCKET?.trim() || DEFAULT_BUCKET;
}

export function canUseSupabaseStorage(): boolean {
  return Boolean(process.env.SUPABASE_URL?.trim() && resolveSupabaseServiceKey());
}

/** Create the private founder-upload bucket once if it does not exist yet. */
export async function ensureFounderUploadBucket(
  client: SupabaseClient = getStorageClient(),
  bucket: string = getFounderUploadBucket(),
): Promise<void> {
  if (ensuredBuckets.has(bucket)) return;

  const { data: existing, error: getError } = await client.storage.getBucket(bucket);
  if (existing && !getError) {
    ensuredBuckets.add(bucket);
    return;
  }

  const { error: createError } = await client.storage.createBucket(bucket, {
    public: false,
    fileSizeLimit: '10MB',
    allowedMimeTypes: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream',
    ],
  });

  if (createError) {
    const message = createError.message.toLowerCase();
    // Concurrent first uploads / already-created race.
    if (!message.includes('already exists') && !message.includes('duplicate')) {
      throw new Error(`Failed to ensure founder upload bucket "${bucket}": ${createError.message}`);
    }
  }

  ensuredBuckets.add(bucket);
}

function localBlobRoot(): string {
  const configured = process.env.LAUNCHOS_LOCAL_UPLOAD_DIR?.trim();
  if (configured) return configured;
  return join(tmpdir(), 'startup-studio-founder-uploads');
}

function localBlobPath(storageKey: string): string {
  const digest = createHash('sha256').update(storageKey).digest('hex').slice(0, 24);
  const safeName = storageKey.replace(/[^a-zA-Z0-9._/-]/g, '_');
  return join(localBlobRoot(), digest, safeName);
}

function blobCtx(storageKey: string, tenantId?: string, userId?: string) {
  const parts = storageKey.split('/');
  return uploadFieldCtx({
    tenantId: tenantId || parts[0] || 'unknown',
    userId: userId || parts[1] || 'unknown',
    column: 'body',
    storageKey,
  });
}

function maybeEncryptBody(
  body: Buffer,
  storageKey: string,
  tenantId?: string,
  userId?: string,
): Buffer {
  if (!isDataEncryptionEnabled()) return body;
  return encryptBytes(body, blobCtx(storageKey, tenantId, userId));
}

function maybeDecryptBody(
  body: Buffer,
  storageKey: string,
  tenantId?: string,
  userId?: string,
): Buffer {
  if (!isDataEncryptionEnabled()) return body;
  try {
    return decryptBytes(body, blobCtx(storageKey, tenantId, userId));
  } catch {
    // Dual-read: legacy plaintext blobs remain readable until re-uploaded/backfilled.
    return body;
  }
}

/** Upload founder resume bytes. Uses local disk+memory when Supabase service key is absent. */
export async function uploadFounderBlob(input: {
  storageKey: string;
  body: Buffer;
  mimeType?: string;
  tenantId?: string;
  userId?: string;
}): Promise<{ bucket: string; storageKey: string; mode: 'supabase' | 'memory' }> {
  const bucket = getFounderUploadBucket();
  const body = maybeEncryptBody(input.body, input.storageKey, input.tenantId, input.userId);
  if (!canUseSupabaseStorage()) {
    const mimeType = input.mimeType || 'application/octet-stream';
    memoryBlobs.set(input.storageKey, { body, mimeType });
    const path = localBlobPath(input.storageKey);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, body);
    writeFileSync(`${path}.meta.json`, JSON.stringify({ mimeType }), 'utf8');
    return { bucket, storageKey: input.storageKey, mode: 'memory' };
  }

  const client = getStorageClient();
  await ensureFounderUploadBucket(client, bucket);
  const { error } = await client.storage.from(bucket).upload(input.storageKey, body, {
    contentType: isDataEncryptionEnabled()
      ? 'application/octet-stream'
      : input.mimeType || 'application/octet-stream',
    upsert: false,
  });
  if (error) {
    throw new Error(`Failed to upload founder blob: ${error.message}`);
  }
  return { bucket, storageKey: input.storageKey, mode: 'supabase' };
}

export async function downloadFounderBlob(
  storageKey: string,
  opts?: { tenantId?: string; userId?: string },
): Promise<Buffer> {
  if (!canUseSupabaseStorage()) {
    const cached = memoryBlobs.get(storageKey);
    if (cached) {
      return maybeDecryptBody(cached.body, storageKey, opts?.tenantId, opts?.userId);
    }

    const path = localBlobPath(storageKey);
    try {
      const body = readFileSync(path);
      let mimeType = 'application/octet-stream';
      try {
        const meta = JSON.parse(readFileSync(`${path}.meta.json`, 'utf8')) as {
          mimeType?: string;
        };
        mimeType = meta.mimeType || mimeType;
      } catch {
        // meta is optional
      }
      memoryBlobs.set(storageKey, { body, mimeType });
      return maybeDecryptBody(body, storageKey, opts?.tenantId, opts?.userId);
    } catch {
      throw new Error(
        `Local founder blob not found: ${storageKey}. Re-upload the file (or set SUPABASE_SERVICE_KEY for durable Supabase storage).`,
      );
    }
  }

  const client = getStorageClient();
  const bucket = getFounderUploadBucket();
  const { data, error } = await client.storage.from(bucket).download(storageKey);
  if (error || !data) {
    throw new Error(`Failed to download founder blob: ${error?.message ?? 'no data'}`);
  }
  const raw = Buffer.from(await data.arrayBuffer());
  return maybeDecryptBody(raw, storageKey, opts?.tenantId, opts?.userId);
}

export function resetFounderBlobMemory() {
  memoryBlobs.clear();
  storageClient = null;
  ensuredBuckets.clear();
  try {
    rmSync(localBlobRoot(), { recursive: true, force: true });
  } catch {
    // ignore cleanup failures in tests
  }
}
