import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { storeUploadedFile } from '@/lib/ingestion/ingest-artifact-service'

const uploadFieldsSchema = z.object({
  tenantId: z.string().min(1),
  userId: z.string().min(1),
  knowledgeCollectionId: z.string().optional(),
  collectionKey: z.string().optional(),
  collectionName: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file')

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: 'Missing file field in multipart form' },
        { status: 400 }
      )
    }

    const fields = uploadFieldsSchema.parse({
      tenantId: formData.get('tenantId'),
      userId: formData.get('userId'),
      knowledgeCollectionId: formData.get('knowledgeCollectionId') || undefined,
      collectionKey: formData.get('collectionKey') || undefined,
      collectionName: formData.get('collectionName') || undefined,
    })

    const buffer = Buffer.from(await file.arrayBuffer())
    if (buffer.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Uploaded file is empty' },
        { status: 400 }
      )
    }

    const result = await storeUploadedFile({
      tenantId: fields.tenantId,
      userId: fields.userId,
      fileName: file.name || 'upload.bin',
      mimeType: file.type || undefined,
      buffer,
      knowledgeCollectionId: fields.knowledgeCollectionId,
      collectionKey: fields.collectionKey,
      collectionName: fields.collectionName,
    })

    return NextResponse.json(
      {
        success: true,
        artifact: result.artifact,
        sourceBinding: result.sourceBinding,
        ingestJob: result.ingestJob,
        contentRef: result.contentRef,
        contentHash: result.contentHash,
        version: result.version,
        supersedesId: result.supersedesId,
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: 'Validation failed', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Failed to store uploaded file', error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to store uploaded file',
      },
      { status: 500 }
    )
  }
}
