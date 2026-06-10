import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { resolveAdminSession } from '@/lib/integrations/admin-session';
import {
  addTenantFromSiteUrl,
  listUserTenants,
  maybePromoteTenantForFirstAgent,
  setActiveTenantForUser,
} from '@/lib/admin/tenant-context';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const tenants = await listUserTenants(session.email, session.userId);
  const activeTenantId = tenants.find((t) => t.isActive)?.id ?? session.tenantId;

  return NextResponse.json({ success: true, tenants, activeTenantId });
}

const activeSchema = z.object({
  action: z.literal('set-active'),
  tenantId: z.string().min(1),
});

const promoteSchema = z.object({
  action: z.literal('promote-first-agent'),
  brandName: z.string().optional(),
  agentName: z.string().min(1),
  agentId: z.string().min(1),
});

const addWebsiteSchema = z.object({
  action: z.literal('add-website'),
  siteRootUrl: z.string().url(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const session = await resolveAdminSession(request);
  if (!session) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();

  if (body?.action === 'set-active') {
    const parsed = activeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
    }
    const result = await setActiveTenantForUser(
      session.email,
      session.userId,
      parsed.data.tenantId,
    );
    return NextResponse.json({ success: true, ...result });
  }

  if (body?.action === 'add-website') {
    const parsed = addWebsiteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
    }
    const result = await addTenantFromSiteUrl({
      email: session.email,
      userId: session.userId,
      siteRootUrl: parsed.data.siteRootUrl,
    });
    return NextResponse.json({ success: true, ...result });
  }

  if (body?.action === 'promote-first-agent') {
    const parsed = promoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid body' }, { status: 400 });
    }
    const result = await maybePromoteTenantForFirstAgent({
      email: session.email,
      userId: session.userId,
      currentTenantId: session.tenantId,
      brandName: parsed.data.brandName,
      agentName: parsed.data.agentName,
      agentId: parsed.data.agentId,
    });
    return NextResponse.json({ success: true, ...result });
  }

  return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
}
