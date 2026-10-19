import { getPlatformConfig } from './config';
import type { SecurityContext } from '@/lib/db/types';

export type PlatformDbOperation = {
  operation: 'create' | 'read' | 'update' | 'delete' | 'list';
  table: string;
  data?: Record<string, unknown>;
  where?: Record<string, unknown>;
  updateData?: Record<string, unknown>;
  orderBy?: Record<string, unknown>;
  take?: number;
  skip?: number;
};

type PlatformSuccessBody<T> = {
  success: true;
  tenantId: string;
  schemaName: string;
  data: T;
  metadata?: Record<string, unknown>;
};

type PlatformErrorBody = {
  success: false;
  error: string;
  code: string;
};

export class PlatformClientError extends Error {
  code: string;

  constructor(message: string, code = 'platform_error') {
    super(message);
    this.name = 'PlatformClientError';
    this.code = code;
  }
}

export async function platformFetch<T>(
  path: string,
  init?: RequestInit & {
    json?: Record<string, unknown>;
    securityContext?: Pick<SecurityContext, 'tenantId' | 'userId' | 'role'>;
  },
): Promise<T> {
  const config = getPlatformConfig();
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${config.accessToken}`);
  headers.set('X-Tenant-Id', config.tenantId);
  headers.set('X-PG-Schema', config.schemaName);

  let body = init?.body;
  if (init?.json !== undefined) {
    headers.set('Content-Type', 'application/json');
    const payload =
      init.securityContext !== undefined
        ? { ...init.json, securityContext: init.securityContext }
        : init.json;
    body = JSON.stringify(payload);
  }

  const response = await fetch(`${config.baseUrl}${path}`, {
    ...init,
    headers,
    body,
  });

  let parsed: PlatformSuccessBody<T> | PlatformErrorBody | null = null;
  try {
    parsed = (await response.json()) as PlatformSuccessBody<T> | PlatformErrorBody;
  } catch {
    throw new PlatformClientError(`Platform request failed (${response.status})`, 'invalid_response');
  }

  if (!response.ok || !parsed || parsed.success !== true) {
    const errorBody = parsed && parsed.success === false ? parsed : null;
    throw new PlatformClientError(
      errorBody?.error || `Platform request failed (${response.status})`,
      errorBody?.code || 'platform_error',
    );
  }

  return parsed.data;
}

export async function platformDbOperation<T>(
  operation: PlatformDbOperation,
  securityContext: Pick<SecurityContext, 'tenantId' | 'userId' | 'role'>,
): Promise<T> {
  return platformFetch<T>('/api/platform/db/ops', {
    method: 'POST',
    json: operation,
    securityContext,
  });
}
