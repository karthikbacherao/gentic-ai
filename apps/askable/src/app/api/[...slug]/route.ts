import { apiJsonError } from '@/lib/platform/errors';

type RouteParams = { params: Promise<{ slug?: string[] }> };

/**
 * Catch-all for unmatched /api/* paths.
 * Specific route segments (e.g. /api/platform/...) take precedence.
 * Agents receive structured JSON instead of the HTML app shell 404.
 */
async function handle(req: Request, { params }: RouteParams) {
  const { slug } = await params;
  const path = `/api/${(slug || []).join('/')}`;
  const method = req.method;

  return apiJsonError(404, 'not_found', `No API route matches ${method} ${path}`, {
    resolution:
      'Use documented endpoints at https://askable.gentic.in/openapi.json or browse https://askable.gentic.in/developers for Askable by Gentic AI / Gentic Platform API docs.',
    docsUrl: 'https://askable.gentic.in/openapi.json',
  });
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
export const OPTIONS = handle;
