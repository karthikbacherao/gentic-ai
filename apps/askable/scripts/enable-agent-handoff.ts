/**
 * Enable (or create) agent handoff with a phone number.
 * Default telephony provider: Twilio.
 *
 * From apps/askable:
 *   npx tsx scripts/enable-agent-handoff.ts --agent askable-homepage --phone +918197991999
 *   npx tsx scripts/enable-agent-handoff.ts --agent askable-sales --phone +918197991999 --create-if-missing --clone-from askable-homepage --name "Askable Sales" --type sales
 */

import path from 'path';
import { config } from 'dotenv';

config({ path: path.join(__dirname, '..', '.env') });
config({ path: path.join(__dirname, '..', '.env.local') });
config({ path: path.join(__dirname, '..', '.env.development') });

function arg(name: string): string | undefined {
  const idx = process.argv.indexOf(`--${name}`);
  if (idx >= 0 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1];
  }
  return undefined;
}

function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

const FRUSTRATION_GUIDELINES = [
  'Human handoff is available. Use it when:',
  '(1) the user explicitly asks for a human, person, sales/support agent, or manager;',
  '(2) the user shows clear frustration, anger, agitation, or repeated dissatisfaction after you tried to help;',
  '(3) a high-intent lead wants to talk now.',
  'Website/widget: collect full E.164 phone then call request_sales_callback in the same turn.',
  'Live phone: call transfer_to_agent with a short summary in the same turn.',
  'If resolved without a human, call decline_handoff before ending.',
  'Never claim you transferred without invoking the tool.',
].join(' ');

async function main() {
  const agentId = arg('agent');
  const phoneRaw = arg('phone');
  const provider = (arg('provider') || 'twilio') as 'twilio' | 'exotel' | 'auto';
  const createIfMissing = hasFlag('create-if-missing');
  const cloneFrom = arg('clone-from');
  const name = arg('name');
  const type = arg('type') || 'sales';
  const frustration = hasFlag('frustration') || true;

  if (!agentId || !phoneRaw) {
    console.error(
      'Usage: npx tsx scripts/enable-agent-handoff.ts --agent <id> --phone <+E164> [--provider twilio|exotel|auto] [--create-if-missing --clone-from askable-homepage] [--name "..."] [--type sales]',
    );
    process.exit(1);
  }

  const { default: prisma } = await import('@repo/database');
  const { formatPhoneToE164 } = await import('../src/lib/phone');

  const phone = formatPhoneToE164(phoneRaw) || phoneRaw;
  if (!phone.startsWith('+')) {
    console.error('Phone must be E.164 (e.g. +918197991999). Got:', phone);
    process.exit(1);
  }

  let agent = await prisma.askbAgent.findUnique({ where: { id: agentId } });

  if (!agent && createIfMissing) {
    if (!cloneFrom) {
      console.error('--create-if-missing requires --clone-from <agentId>');
      process.exit(1);
    }
    const source = await prisma.askbAgent.findUnique({ where: { id: cloneFrom } });
    if (!source) {
      console.error('Clone source not found:', cloneFrom);
      process.exit(1);
    }
    const base = (source.configuration as Record<string, unknown>) || {};
    agent = await prisma.askbAgent.create({
      data: {
        id: agentId,
        tenantId: source.tenantId,
        userId: source.userId,
        name: name || agentId,
        type,
        status: 'active',
        configuration: base as object,
      },
    });
    console.log('Created agent', agentId, 'from', cloneFrom);
  }

  if (!agent) {
    console.error('Agent not found:', agentId, '(pass --create-if-missing to upsert)');
    process.exit(1);
  }

  const configuration: Record<string, unknown> = {
    ...((agent.configuration as Record<string, unknown>) || {}),
    enableHandoff: true,
    handoffConfig: {
      telephonyProvider: provider,
      handoffPhoneNumbers: [phone],
      qualificationConfig: {
        guidelines: frustration ? FRUSTRATION_GUIDELINES : 'Offer handoff for high-intent leads and explicit human requests.',
        questions: [
          'What do you need help with most right now?',
          'Is this urgent (need someone now) or can we schedule a callback?',
        ],
        minAnswers: 0,
      },
    },
    agentUx: {
      ...(((agent.configuration as Record<string, unknown>)?.agentUx as Record<string, unknown>) || {}),
      handoffEnabled: true,
      handoffPhoneNumbers: [phone],
    },
  };

  await prisma.askbAgent.update({
    where: { id: agentId },
    data: {
      configuration: configuration as object,
      status: 'active',
      ...(name ? { name } : {}),
    },
  });

  console.log(JSON.stringify({
    ok: true,
    agentId,
    enableHandoff: true,
    phone,
    telephonyProvider: provider,
    note: 'Default callback provider is Twilio unless --provider exotel|auto',
  }, null, 2));

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
