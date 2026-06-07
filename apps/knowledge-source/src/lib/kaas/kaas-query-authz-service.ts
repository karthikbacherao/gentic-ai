/**
 * Copyright (c) 2026 Cogentic Cognitive Solutions Pvt Ltd.
 * All rights reserved.
 *
 * @module knowledge-source/kaas/kaas-query-authz-service
 *
 * G6: tenant RBAC scope for KaaS queries via AskbUserRole.
 */

import { db } from '@/lib/db'
import {
  authorizeKnowledgeQuery,
  type AuthzDenial,
  type KnowledgeQueryAuthzScope,
} from '@repo/lib/gentic/kg'

const DEFAULT_DOCUMENT_CLASSES = [
  `pdf`,
  `docx`,
  `html`,
  `markdown`,
  `text`,
] as const

export type ResolveKnowledgeQueryAuthzInput = {
  tenantId: string
  userId: string
  knowledgeCollectionId?: string | null
  requestedDocumentClasses?: string[] | null
}

function isAuthzDevBypassEnabled(): boolean {
  const flag = process.env.KAAS_AUTHZ_DEV_BYPASS?.trim().toLowerCase()
  return flag === `true` || flag === `1`
}

function isDevAdminUser(userId: string): boolean {
  return process.env.KAAS_AUTHZ_DEV_ADMIN_USER_IDS?.split(`,`)
    .map((id) => id.trim())
    .filter(Boolean)
    .includes(userId) ?? false
}

function buildDevBypassScope(
  input: ResolveKnowledgeQueryAuthzInput,
  role: string,
): KnowledgeQueryAuthzScope {
  const documentClasses = resolveDocumentClassesForRole(role)
  if (role === `admin`) {
    return {
      tenantId: input.tenantId,
      userId: input.userId,
      role,
      knowledgeCollectionIds: `all`,
      allowedDocumentClasses: documentClasses,
    }
  }

  const grantIds = parseCollectionGrants(input.tenantId, input.userId)
  return {
    tenantId: input.tenantId,
    userId: input.userId,
    role,
    knowledgeCollectionIds: grantIds,
    allowedDocumentClasses: documentClasses,
  }
}

/**
 * Resolves collection + document-class scope from AskbUserRole (G6).
 */
export async function resolveKnowledgeQueryAuthz(
  input: ResolveKnowledgeQueryAuthzInput,
): Promise<{ scope: KnowledgeQueryAuthzScope; denials: AuthzDenial[]; allowed: boolean }> {
  if (isAuthzDevBypassEnabled() || isDevAdminUser(input.userId)) {
    const role = isAuthzDevBypassEnabled()
      ? process.env.KAAS_AUTHZ_DEFAULT_ROLE?.trim() || `admin`
      : `admin`
    const scope = buildDevBypassScope(input, role)
    const authz = authorizeKnowledgeQuery({
      tenantId: input.tenantId,
      userId: input.userId,
      knowledgeCollectionId: input.knowledgeCollectionId,
      requestedDocumentClasses: input.requestedDocumentClasses,
      resolvedScope: scope,
    })
    return {
      ...authz,
      scope: {
        ...authz.scope,
        role,
      },
    }
  }

  const client = db as any
  const roleRecord = await resolveActiveUserRole(
    client,
    input.tenantId,
    input.userId,
  )

  const role = roleRecord?.role ?? inferDevRole(input.userId)
  const scope = await buildScopeForRole(client, {
    tenantId: input.tenantId,
    userId: input.userId,
    role,
  })

  const authz = authorizeKnowledgeQuery({
    tenantId: input.tenantId,
    userId: input.userId,
    knowledgeCollectionId: input.knowledgeCollectionId,
    requestedDocumentClasses: input.requestedDocumentClasses,
    resolvedScope: scope,
  })

  return {
    ...authz,
    scope: {
      ...authz.scope,
      role,
    },
  }
}

async function resolveActiveUserRole(
  client: any,
  tenantId: string,
  userId: string,
) {
  const user = await client.user.findUnique({
    where: { id: userId },
    select: { email: true },
  })
  if (!user?.email) {
    return null
  }
  return client.askbUserRole.findFirst({
    where: {
      tenantId,
      email: user.email,
      isActive: true,
    },
  })
}

function inferDevRole(userId: string): string {
  if (isDevAdminUser(userId)) {
    return `admin`
  }
  return process.env.KAAS_AUTHZ_DEFAULT_ROLE?.trim() || `user`
}

async function buildScopeForRole(
  client: any,
  input: { tenantId: string; userId: string; role: string },
): Promise<KnowledgeQueryAuthzScope> {
  const documentClasses = resolveDocumentClassesForRole(input.role)

  if (input.role === `admin`) {
    return {
      tenantId: input.tenantId,
      userId: input.userId,
      role: input.role,
      knowledgeCollectionIds: `all`,
      allowedDocumentClasses: documentClasses,
    }
  }

  const collections = await client.askbKnowledgeCollection.findMany({
    where: {
      tenantId: input.tenantId,
      status: `active`,
      userId: input.userId,
    },
    select: { id: true },
  })

  const grantIds = parseCollectionGrants(input.tenantId, input.userId)
  const mergedIds = Array.from(
    new Set([...collections.map((c: { id: string }) => c.id), ...grantIds]),
  )

  return {
    tenantId: input.tenantId,
    userId: input.userId,
    role: input.role,
    knowledgeCollectionIds: mergedIds,
    allowedDocumentClasses: documentClasses,
  }
}

function resolveDocumentClassesForRole(
  role: string,
): KnowledgeQueryAuthzScope['allowedDocumentClasses'] {
  const raw = process.env.KAAS_AUTHZ_ROLE_DOCUMENT_CLASSES_JSON?.trim()
  if (raw) {
    try {
      const map = JSON.parse(raw) as Record<string, string[]>
      const list = map[role]
      if (Array.isArray(list) && list.length > 0) {
        return list
      }
    } catch {
      /* use defaults */
    }
  }
  if (role === `viewer`) {
    return [...DEFAULT_DOCUMENT_CLASSES]
  }
  return `all`
}

function parseCollectionGrants(tenantId: string, userId: string): string[] {
  const raw = process.env.KAAS_AUTHZ_USER_COLLECTION_GRANTS_JSON?.trim()
  if (!raw) {
    return []
  }
  try {
    const map = JSON.parse(raw) as Record<
      string,
      Record<string, string[]>
    >
    return map[tenantId]?.[userId] ?? []
  } catch {
    return []
  }
}
