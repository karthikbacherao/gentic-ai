import { createHash } from 'node:crypto'

export function hashContent(buffer: Buffer): string {
  return createHash('sha256').update(buffer).digest('hex')
}

export function sanitizeFileName(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() || 'upload.bin'
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 200) || 'upload.bin'
}

export function buildContentRef(input: {
  tenantId: string
  contentHash: string
  version: number
  fileName: string
}): string {
  const safeName = sanitizeFileName(input.fileName)
  return `${input.tenantId}/${input.contentHash}/v${input.version}/${safeName}`
}

export function nextArtifactVersion(
  latest: { id: string; version: number } | null
): { version: number; supersedesId: string | null } {
  if (!latest) {
    return { version: 1, supersedesId: null }
  }
  return { version: latest.version + 1, supersedesId: latest.id }
}
