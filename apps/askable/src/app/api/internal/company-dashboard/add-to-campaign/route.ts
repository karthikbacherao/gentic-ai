import { NextRequest, NextResponse } from 'next/server';
import prisma from '@repo/database';
import { createLemlistLeadInCampaign } from '@/lib/integrations/lemlist';

const DEFAULT_TENANT_ID =
  process.env.ASKABLE_INTERNAL_COMPANY_TENANT_ID ||
  'askableInternalCompanyDashboard';

export const dynamic = 'force-dynamic';

type CampaignChannel = 'email' | 'telephony' | 'linkedin';

function getCampaignIdForChannel(channel: CampaignChannel): string | undefined {
  switch (channel) {
    case 'email':
      return process.env.LEMLIST_CAMPAIGN_ID_EMAIL;
    case 'telephony':
      return process.env.LEMLIST_CAMPAIGN_ID_TELEPHONY;
    case 'linkedin':
      return process.env.LEMLIST_CAMPAIGN_ID_LINKEDIN;
    default:
      return undefined;
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const { channel, personLeadId, tenantId } = body || {};

  const resolvedTenantId: string = tenantId || DEFAULT_TENANT_ID;

  if (!personLeadId || typeof personLeadId !== 'string') {
    return NextResponse.json(
      { error: 'personLeadId is required' },
      { status: 400 }
    );
  }

  if (
    channel !== 'email' &&
    channel !== 'telephony' &&
    channel !== 'linkedin'
  ) {
    return NextResponse.json(
      { error: 'channel must be email, telephony, or linkedin' },
      { status: 400 }
    );
  }

  const campaignId = getCampaignIdForChannel(channel);
  if (!campaignId) {
    return NextResponse.json(
      {
        error: 'Campaign not configured',
        details: `Set LEMLIST_CAMPAIGN_ID_${channel.toUpperCase()} (or the matching env for this channel).`,
      },
      { status: 503 }
    );
  }

  const person = await prisma.askCdPersonLead.findFirst({
    where: {
      id: personLeadId,
      tenantId: resolvedTenantId,
    },
    include: {
      businessLead: true,
    },
  });

  if (!person) {
    return NextResponse.json(
      { error: 'Person lead not found for this tenant' },
      { status: 404 }
    );
  }

  if (!person.email || !String(person.email).trim()) {
    return NextResponse.json(
      {
        error: 'Email required',
        details:
          'Lemlist requires an email to add a lead. Enrichment did not produce an email for this contact.',
      },
      { status: 400 }
    );
  }

  try {
    const created = await createLemlistLeadInCampaign({
      campaignId,
      email: person.email.trim(),
      firstName: person.firstName || undefined,
      lastName: person.lastName || undefined,
      companyName: person.businessLead?.name || undefined,
      jobTitle: person.roleTitle || undefined,
      linkedinUrl: person.linkedinUrl || undefined,
      phone: person.phoneNumber || undefined,
    });

    return NextResponse.json({
      success: true,
      channel,
      campaignId,
      lemlistLeadId: created._id,
      email: created.email,
    });
  } catch (error) {
    console.error('[company-dashboard/add-to-campaign]', error);
    return NextResponse.json(
      {
        error: 'Failed to add lead to campaign',
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
