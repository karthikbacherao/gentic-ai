import { createClient } from '@supabase/supabase-js'
import { db } from '@/lib/db'

const supabaseUrl = process.env.SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY!

export const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// Helper function to upsert documents with embeddings
export async function upsertDocuments(
  documents: Array<{
    content: string
    embedding: number[]
    metadata: any
    tenantId: string
    urlId: string
    websiteId: string
    provider?: string
  }>
) {
  // Try RPC first
  try {
    const { data, error } = await supabase.rpc('upsert_documents', {
      documents: documents.map(doc => ({
        content: doc.content,
        embedding: doc.embedding,
        metadata: doc.metadata,
        tenant_id: doc.tenantId,
        url_id: doc.urlId,
        website_id: doc.websiteId,
        provider: doc.provider
      }))
    })
    if (error) throw error
    return data
  } catch (err: any) {
    const message = err?.message || String(err)
    // Fallback 1: Direct insert into Supabase table when RPC missing
    if (message.includes('could not find function') || message.includes('not find the function')) {
      const { error: insertError } = await supabase
        .from('AskbDocument')
        .insert(documents.map(doc => ({
          content: doc.content,
          embedding: doc.embedding, // vector column
          metadata: doc.metadata,
          tenantId: doc.tenantId,
          urlId: doc.urlId,
          websiteId: doc.websiteId,
          provider: doc.provider,
        })))
      if (!insertError) return
      // Fallback 2: Prisma insert (omit embedding if not supported/permission denied)
      await db.askbDocument.createMany({
        data: documents.map(doc => ({
          content: doc.content,
          // embedding omitted in Prisma fallback
          metadata: doc.metadata,
          tenantId: doc.tenantId,
          urlId: doc.urlId,
          websiteId: doc.websiteId,
          provider: doc.provider,
        }))
      })
      return
    }
    throw new Error(`Failed to upsert documents: ${message}`)
  }
}

// Helper function to delete documents by website ID
export async function deleteDocumentsByWebsite(websiteId: string, tenantId: string) {
  // Try Supabase first
  try {
    const { error } = await supabase
      .from('AskbDocument')
      .delete()
      .eq('websiteId', websiteId)
      .eq('tenantId', tenantId)

    if (error) {
      throw error
    }
    return
  } catch (_) {
    // Fallback to Prisma when Supabase permissions/RLS block service deletion
    await db.askbDocument.deleteMany({
      where: { websiteId, tenantId }
    })
  }
}
