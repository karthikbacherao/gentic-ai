import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { readDefinitionMarkdown, writeDefinitionMarkdown } from '@/lib/definitions-store';
import { assertCanMutate, assertCanRead } from '@/lib/api-auth';

const putBody = z.object({
  content: z.string(),
});

export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = assertCanRead(request);
  if (auth) return auth;
  const { id } = await ctx.params;
  try {
    const content = await readDefinitionMarkdown(id);
    return NextResponse.json({ id, content });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Read failed';
    const status = msg.includes('not found') ? 404 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}

export async function PUT(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const auth = assertCanMutate(request);
  if (auth) return auth;
  const { id } = await ctx.params;
  let body: z.infer<typeof putBody>;
  try {
    body = putBody.parse(await request.json());
  } catch {
    return NextResponse.json({ error: 'Invalid body: { content: string }' }, { status: 400 });
  }
  try {
    await writeDefinitionMarkdown(id, body.content);
    return NextResponse.json({ ok: true, id });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Write failed';
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
