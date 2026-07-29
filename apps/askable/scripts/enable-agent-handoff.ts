/**
 * Enable (or create) agent handoff with a phone number.
 * Default telephony provider: Twilio.
 *
 * From apps/askable:
 *   # Development DB (default — .env.development)
 *   npx tsx scripts/enable-agent-handoff.ts --agent askable-homepage --phone +918197991999
 *
 *   # Production DB (.env.production) — requires --confirm-prod
 *   # Redis cache is disabled for this CLI (avoids local ETIMEDOUT to prod Redis).
 *   npx tsx scripts/enable-agent-handoff.ts --env production --confirm-prod \
 *     --agent askable-homepage --phone +918197991999 --provider twilio
 *
 *   npx tsx scripts/enable-agent-handoff.ts --agent askable-sales --phone +918197991999 \
 *     --create-if-missing --clone-from askable-homepage --name "Askable Sales" --type sales
 */

import path from 'path';
import { config } from 'dotenv';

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

type TargetEnv = 'development' | 'staging' | 'production' | 'test';

function resolveTargetEnv(): TargetEnv {
  if (hasFlag('production') || hasFlag('prod')) return 'production';
  const raw = (arg('env') || 'development').trim().toLowerCase();
  if (raw === 'prod') return 'production';
  if (raw === 'development' || raw === 'staging' || raw === 'production' || raw === 'test') {
    return raw;
  }
  console.error(`Unknown --env "${raw}". Use development | staging | production | test.`);
  process.exit(1);
}

function loadEnvForTarget(target: TargetEnv): void {
  const root = path.join(__dirname, '..');
  // Base files first (non-override), then target file with override so DATABASE_URL wins.
  config({ path: path.join(root, '.env') });
  config({ path: path.join(root, '.env.local') });
  const targetFile =
    target === 'development'
      ? '.env.development'
      : target === 'staging'
        ? '.env.staging'
        : target === 'production'
          ? '.env.production'
          : '.env.test';
  const result = config({ path: path.join(root, targetFile), override: true });
  if (result.error) {
    console.error(`Failed to load ${targetFile}:`, result.error.message);
    process.exit(1);
  }
}

function dbHostHint(url: string | undefined): string {
  if (!url) return '(DATABASE_URL missing)';
  try {
    const u = new URL(url);
    const user = decodeURIComponent(u.username || '');
    return `${user}@${u.hostname}${u.port ? `:${u.port}` : ''}/${(u.pathname || '/').replace(/^\//, '') || 'postgres'}`;
  } catch {
    return '(unparseable DATABASE_URL)';
  }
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

const targetEnv = resolveTargetEnv();
loadEnvForTarget(targetEnv);

// CLI scripts must not pull in prod Redis (unreachable from laptops → ETIMEDOUT spam).
process.env.PRISMA_REDIS_CACHE = 'false';
delete process.env.REDIS_URL;
delete process.env.ASKABLE_AGENT_MEM_REDIS_URL;
delete process.env.AGENT_MEM_REDIS_URL;
// Keep DATABASE_URL from the target env file as-is.
// Do NOT swap in DIRECT_URL for production: db.gentic.in:5432 with user `postgres`
// fails with "FATAL: Tenant or user not found"; the pooler URL (:6543, postgres.postgres)
// is the working app connection string.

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
      [
        'Usage:',
        '  npx tsx scripts/enable-agent-handoff.ts --agent <id> --phone <+E164>',
        '    [--provider twilio|exotel|auto]',
        '    [--env development|staging|production|test]   # default: development',
        '    [--confirm-prod]                              # required when --env production',
        '    [--create-if-missing --clone-from askable-homepage] [--name "..."] [--type sales]',
        '',
        'Production example:',
        '  npx tsx scripts/enable-agent-handoff.ts --env production --confirm-prod \\',
        '    --agent askable-homepage --phone +918197991999 --provider twilio',
      ].join('\n'),
    );
    process.exit(1);
  }

  if (targetEnv === 'production' && !hasFlag('confirm-prod')) {
    console.error(
      'Refusing to write production DB without --confirm-prod.\n' +
        'Example: --env production --confirm-prod --agent askable-homepage --phone +918197991999',
    );
    process.exit(1);
  }

  console.log(`Target env: ${targetEnv}`);
  console.log(`DATABASE_URL host: ${dbHostHint(process.env.DATABASE_URL)}`);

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
        guidelines: frustration
          ? FRUSTRATION_GUIDELINES
          : 'Offer handoff for high-intent leads and explicit human requests.',
        questions: [
          'What do you need help with most right now?',
          'Is this urgent (need someone now) or can we schedule a callback?',
        ],
        minAnswers: 0,
      },
    },
    agentUx: {
      ...(((agent.configuration as Record<string, unknown>)?.agentUx as Record<string, unknown>) ||
        {}),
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

  console.log(
    JSON.stringify(
      {
        ok: true,
        env: targetEnv,
        dbHost: dbHostHint(process.env.DATABASE_URL),
        agentId,
        enableHandoff: true,
        phone,
        telephonyProvider: provider,
        note: 'Default callback provider is Twilio unless --provider exotel|auto',
      },
      null,
      2,
    ),
  );

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
