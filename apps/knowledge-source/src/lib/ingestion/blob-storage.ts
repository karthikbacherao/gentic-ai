import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const DEFAULT_BUCKET = 'knowledge-ingest'

let storageClient: SupabaseClient | null = null

function getStorageClient(): SupabaseClient {
  if (storageClient) {
    return storageClient
  }

  const supabaseUrl = process.env.SUPABASE_URL
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY

  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_KEY are required for ingest blob storage')
  }

  storageClient = createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  return storageClient
}

export function getIngestStorageBucket(): string {
  return process.env.KNOWLEDGE_INGEST_STORAGE_BUCKET || DEFAULT_BUCKET
}

export async function uploadIngestBlob(input: {
  contentRef: string
  body: Buffer
  mimeType?: string
}): Promise<{ bucket: string; contentRef: string }> {
  const client = getStorageClient()
  const bucket = getIngestStorageBucket()

  const { error } = await client.storage.from(bucket).upload(input.contentRef, input.body, {
    contentType: input.mimeType || 'application/octet-stream',
    upsert: false,
  })

  if (error) {
    throw new Error(`Failed to upload ingest blob: ${error.message}`)
  }

  return { bucket, contentRef: input.contentRef }
}

export async function downloadIngestBlob(contentRef: string): Promise<Buffer> {
  const client = getStorageClient()
  const bucket = getIngestStorageBucket()

  const { data, error } = await client.storage
    .from(bucket)
    .download(contentRef)

  if (error || !data) {
    throw new Error(
      `Failed to download ingest blob at ${contentRef}: ${error?.message ?? 'no data'}`,
    )
  }

  return Buffer.from(await data.arrayBuffer())
}
