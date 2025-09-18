import { createClient } from '@supabase/supabase-js'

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

  if (error) {
    throw new Error(`Failed to upsert documents: ${error.message}`)
  }

  return data
}

// Helper function to delete documents by website ID
export async function deleteDocumentsByWebsite(websiteId: string, tenantId: string) {
  const { error } = await supabase
    .from('AskbDocument')
    .delete()
    .eq('websiteId', websiteId)
    .eq('tenantId', tenantId)

  if (error) {
    throw new Error(`Failed to delete documents: ${error.message}`)
  }
}
