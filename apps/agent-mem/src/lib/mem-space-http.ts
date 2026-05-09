import { MemSpaceError } from '@repo/lib/gentic/mem';

export function jsonIfMemSpaceError(error: unknown): Response | null {
  if (!(error instanceof MemSpaceError)) return null;
  return Response.json({ error: error.code, message: error.message }, { status: 422 });
}
