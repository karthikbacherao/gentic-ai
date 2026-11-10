import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_BUCKET = 'launchos-founder-uploads';
const memoryBlobs = new Map<string, { body: Buffer; mimeType: string }>();

let storageClient: SupabaseClient | null = null;

function getStorageClient(): SupabaseClient {
  if (storageClient) return storageClient;
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY are required for founder uploads');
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
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_KEY?.trim());
}

/** Upload founder resume bytes. Uses in-memory store when Supabase env is absent (local/memory). */
export async function uploadFounderBlob(input: {
  storageKey: string;
  body: Buffer;
  mimeType?: string;
}): Promise<{ bucket: string; storageKey: string; mode: 'supabase' | 'memory' }> {
  const bucket = getFounderUploadBucket();
  if (!canUseSupabaseStorage()) {
    memoryBlobs.set(input.storageKey, {
      body: input.body,
      mimeType: input.mimeType || 'application/octet-stream',
    });
    return { bucket, storageKey: input.storageKey, mode: 'memory' };
  }

  const client = getStorageClient();
  const { error } = await client.storage.from(bucket).upload(input.storageKey, input.body, {
    contentType: input.mimeType || 'application/octet-stream',
    upsert: false,
  });
  if (error) {
    throw new Error(`Failed to upload founder blob: ${error.message}`);
  }
  return { bucket, storageKey: input.storageKey, mode: 'supabase' };
}

export async function downloadFounderBlob(storageKey: string): Promise<Buffer> {
  if (!canUseSupabaseStorage()) {
    const row = memoryBlobs.get(storageKey);
    if (!row) throw new Error(`Memory blob not found: ${storageKey}`);
    return row.body;
  }
  const client = getStorageClient();
  const bucket = getFounderUploadBucket();
  const { data, error } = await client.storage.from(bucket).download(storageKey);
  if (error || !data) {
    throw new Error(`Failed to download founder blob: ${error?.message ?? 'no data'}`);
  }
  return Buffer.from(await data.arrayBuffer());
}

export function resetFounderBlobMemory() {
  memoryBlobs.clear();
}
