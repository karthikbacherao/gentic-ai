/* eslint-disable @typescript-eslint/no-explicit-any */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { db } from '@/lib/db'

function resolveSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim() || ''
  const serviceKey =
    process.env.SUPABASE_SERVICE_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    ''
  if (!url || !serviceKey) {
    return null
  }
  return { url, serviceKey }
}

const config = resolveSupabaseConfig()

/** Null when SUPABASE_URL / service key env are unset — no hardcoded production fallbacks. */
export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null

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
  console.log('📄 Upserting documents:', documents.length)
  console.log('📄 Sample embedding length:', documents[0]?.embedding?.length)
  console.log('📄 Sample embedding type:', typeof documents[0]?.embedding)
  console.log('📄 Sample embedding first 5 values:', documents[0]?.embedding?.slice(0, 5))
  try {
    if (!supabase) {
      throw new Error('Supabase not configured: set SUPABASE_URL and SUPABASE_SERVICE_KEY (or SUPABASE_SERVICE_ROLE_KEY)')
    }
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
      if (!supabase) {
        throw new Error('Supabase not configured: set SUPABASE_URL and SUPABASE_SERVICE_KEY (or SUPABASE_SERVICE_ROLE_KEY)')
      }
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
      // Fallback 2: Prisma insert with native embedding support
      console.log('📄 Using Prisma fallback for document insertion')
      console.log('📄 Prisma embedding length:', documents[0]?.embedding?.length)
      const result = await db.askbDocument.createMany({
        data: documents.map(doc => ({
          content: doc.content,
          embedding: doc.embedding, // Now supported as Float[]
          metadata: doc.metadata,
          tenantId: doc.tenantId,
          urlId: doc.urlId,
          websiteId: doc.websiteId,
          provider: doc.provider,
        }))
      })
      console.log('📄 Prisma createMany result:', result)
      return
    }
    throw new Error(`Failed to upsert documents: ${message}`)
  }
}

// Helper function to delete documents by website ID
export async function deleteDocumentsByWebsite(websiteId: string, tenantId: string) {
  // Try Supabase first
  try {
    if (!supabase) {
      throw new Error('Supabase not configured: set SUPABASE_URL and SUPABASE_SERVICE_KEY (or SUPABASE_SERVICE_ROLE_KEY)')
    }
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
