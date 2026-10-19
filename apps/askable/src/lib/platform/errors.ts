import { NextResponse } from 'next/server';

export type PlatformErrorBody = {
  success: false;
  error: string;
  code: string;
  message?: string;
  resolution?: string;
  docsUrl?: string;
};

export type PlatformOkBody<T> = {
  success: true;
} & T;

const DEFAULT_RESOLUTIONS: Record<string, string> = {
  unauthorized: 'Provide Authorization: Bearer <gpt_* platform access token> or an operator session.',
  forbidden: 'Your token lacks the required service scope for this route.',
  not_found: 'Check the path against https://askable.gentic.in/openapi.json and https://askable.gentic.in/developers/api.',
  scope_mismatch: 'Ensure X-Tenant-Id and X-PG-Schema match the access token claims.',
  validation_error: 'Fix the request body or query parameters; see OpenAPI for the schema.',
  service_unavailable: 'Retry later or contact Askable support if the upstream dependency remains down.',
  upstream_error: 'Retry with backoff; if persistent, check Askable status or contact support.',
  method_not_allowed: 'Use an HTTP method documented for this path in OpenAPI.',
};

export function platformError(
  status: number,
  code: string,
  error: string,
  extras?: { resolution?: string; docsUrl?: string }
): NextResponse<PlatformErrorBody> {
  const resolution =
    extras?.resolution ||
    DEFAULT_RESOLUTIONS[code] ||
    'See https://askable.gentic.in/developers/api and https://askable.gentic.in/openapi.json for Askable / Gentic Platform API docs.';

  return NextResponse.json(
    {
      success: false,
      error,
      code,
      message: error,
      resolution,
      docsUrl: extras?.docsUrl || 'https://askable.gentic.in/developers/api',
    },
    {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
    }
  );
}

export function platformOk<T extends Record<string, unknown>>(
  data: T,
  status = 200,
): NextResponse<PlatformOkBody<T>> {
  return NextResponse.json({ success: true, ...data }, { status });
}

/** Structured JSON error for any public API surface (not only platform routes). */
export function apiJsonError(
  status: number,
  code: string,
  error: string,
  extras?: { resolution?: string; docsUrl?: string }
): NextResponse {
  return platformError(status, code, error, extras);
}
