import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { listDefinitionIds, createDefinitionIfMissing } from '@/lib/definitions-store';
import { assertCanMutate, assertCanRead } from '@/lib/api-auth';

const postBody = z.object({
  id: z.string().min(1).max(127),
  content: z.string().optional(),
});

export async function GET(request: NextRequest) {
  const auth = assertCanRead(request);
  if (auth) return auth;
  try {
    const ids = await listDefinitionIds();
    return NextResponse.json({
      definitions: ids.map((id) => ({ id, href: `/dashboard/editor/${id}` })),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'List failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = assertCanMutate(request);
  if (auth) return auth;
  let body: z.infer<typeof postBody>;
  try {
    body = postBody.parse(await request.json());
  } catch {
    return NextResponse.json({ error: 'Invalid body: { id, content? }' }, { status: 400 });
  }
  const initial = body.content ?? `# ${body.id}\n\n`;
  try {
    const created = await createDefinitionIfMissing(body.id, initial);
    if (!created) {
      return NextResponse.json({ error: 'Definition already exists' }, { status: 409 });
    }
    return NextResponse.json({ ok: true, id: body.id, created: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Create failed';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
